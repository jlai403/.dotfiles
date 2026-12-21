import { View, div } from "gpui-kit";
import { closeOverlay, focused, notify, props, run, terminals, terminalRows } from "herdr";

const MOVES = {
  h: "left",
  left: "left",
  j: "down",
  down: "down",
  k: "up",
  up: "up",
  l: "right",
  right: "right",
  pageup: "page_up",
  pagedown: "page_down",
  home: "line_start",
  end: "line_end",
  "0": "line_start",
};
const POLL_MS = 10;
const SETTLE_MS = 100;
const START_TIMEOUT_MS = 80;
const ROW_CHUNK = 128;
const WORD_MOTIONS = ["w", "b", "e", "W", "B", "E"];

const sameCell = (a, b) => Boolean(a && b && a.row === b.row && a.col === b.col);
const sameSelection = (a, b) => Boolean(a && b && sameCell(a.start, b.start) && sameCell(a.end, b.end));

const isWordCell = (text) => {
  if (!text) return false;
  if (text.codePointAt(0) > 127) return true;
  return /^[A-Za-z0-9_]+$/.test(text);
};

const cellClass = (text, big) => {
  if (!text || /^\s+$/.test(text)) return 0;
  if (big) return 1;
  return isWordCell(text) ? 1 : 2;
};

const parseRow = (raw, big) => {
  const cells = [];
  let col = 0;
  for (const cell of raw.cells ?? []) {
    const text = cell.text ?? "";
    const wide = Boolean(cell.wide);
    cells.push({ col, text, wide, cls: cellClass(text, big) });
    col += wide ? 2 : 1;
  }
  if (!cells.length) cells.push({ col: 0, text: "", wide: false, cls: 0 });
  return { cells, wrapped: Boolean(raw.wrapped) };
};

const makeReader = (terminal, big) => {
  const chunks = new Map();
  let total = null;
  const fetchChunk = (index) => {
    if (chunks.has(index)) return chunks.get(index);
    const result = terminalRows(terminal, index * ROW_CHUNK, ROW_CHUNK);
    if (!result) {
      chunks.set(index, null);
      if (total === null) total = 0;
      return null;
    }
    total = result.total;
    const rows = result.rows.map((raw) => parseRow(raw, big));
    chunks.set(index, rows);
    return rows;
  };
  const rowAt = (row) => {
    if (row < 0) return null;
    if (total !== null && row >= total) return null;
    const index = Math.floor(row / ROW_CHUNK);
    const rows = fetchChunk(index);
    if (!rows) return null;
    const offset = row - index * ROW_CHUNK;
    return offset >= 0 && offset < rows.length ? rows[offset] : null;
  };
  return { rowAt, total: () => total ?? 0 };
};

const stepForward = (reader, pos) => {
  const row = reader.rowAt(pos.row);
  if (!row) return null;
  if (pos.idx < 0) return { row: pos.row, idx: 0 };
  if (pos.idx + 1 < row.cells.length) return { row: pos.row, idx: pos.idx + 1 };
  const nextRow = pos.row + 1;
  if (nextRow >= reader.total()) return null;
  if (!reader.rowAt(nextRow)) return null;
  if (row.wrapped) return { row: nextRow, idx: 0 };
  return { row: nextRow, idx: -1 };
};

const stepBackward = (reader, pos) => {
  if (pos.idx < 0) {
    if (pos.row === 0) return null;
    const prev = reader.rowAt(pos.row - 1);
    if (!prev) return null;
    return { row: pos.row - 1, idx: prev.cells.length - 1 };
  }
  const row = reader.rowAt(pos.row);
  if (!row) return null;
  if (pos.idx > 0) return { row: pos.row, idx: pos.idx - 1 };
  if (pos.row === 0) return null;
  const prev = reader.rowAt(pos.row - 1);
  if (!prev) return null;
  if (prev.wrapped) return { row: pos.row - 1, idx: prev.cells.length - 1 };
  return { row: pos.row, idx: -1 };
};

const classAt = (reader, pos) => {
  if (!pos || pos.idx < 0) return 0;
  const row = reader.rowAt(pos.row);
  if (!row) return 0;
  const cell = row.cells[pos.idx];
  return cell ? cell.cls : 0;
};

const cellIndexAt = (row, col) => {
  for (let i = 0; i < row.cells.length; i++) {
    const cell = row.cells[i];
    const width = cell.wide ? 2 : 1;
    if (col >= cell.col && col < cell.col + width) return i;
  }
  return Math.max(0, row.cells.length - 1);
};

const wordForward = (reader, start) => {
  let pos = start;
  const cls = classAt(reader, pos);
  if (cls !== 0) {
    while (true) {
      const next = stepForward(reader, pos);
      if (!next) return null;
      pos = next;
      if (classAt(reader, pos) !== cls) break;
    }
    if (classAt(reader, pos) !== 0) return pos;
  }
  while (classAt(reader, pos) === 0) {
    const next = stepForward(reader, pos);
    if (!next) return null;
    pos = next;
  }
  return pos;
};

const wordBackward = (reader, start) => {
  let pos = stepBackward(reader, start);
  if (!pos) return null;
  while (classAt(reader, pos) === 0) {
    pos = stepBackward(reader, pos);
    if (!pos) return null;
  }
  const cls = classAt(reader, pos);
  while (true) {
    const prev = stepBackward(reader, pos);
    if (!prev || classAt(reader, prev) !== cls) return pos;
    pos = prev;
  }
};

const wordEnd = (reader, start) => {
  let pos = start;
  const cls = classAt(reader, pos);
  if (cls !== 0) {
    const next = stepForward(reader, pos);
    if (!next) return null;
    if (classAt(reader, next) === cls) {
      pos = next;
      while (true) {
        const step = stepForward(reader, pos);
        if (!step || classAt(reader, step) !== cls) return pos;
        pos = step;
      }
    }
    pos = next;
  }
  while (classAt(reader, pos) === 0) {
    const next = stepForward(reader, pos);
    if (!next) return null;
    pos = next;
  }
  const runCls = classAt(reader, pos);
  while (true) {
    const next = stepForward(reader, pos);
    if (!next || classAt(reader, next) !== runCls) return pos;
    pos = next;
  }
};

export default class CopyMode extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.cx = cx;
    this.terminal = focused()?.terminal ?? null;
    this.selecting = false;
    this.pending = [];
    this.busy = true;
    this.closed = false;
    if (!this.terminal) return this.abandon();
    const previous = this.selection();
    run("terminal.select", { terminal: this.terminal, at: "cursor" });
    this.poll(() => {
      const sel = this.selection();
      if (!sel) return null;
      if (previous && sameSelection(sel, previous)) return null;
      return sel;
    }, START_TIMEOUT_MS, (sel) => {
      if (this.closed) return;
      const resolved = sel ?? this.selection();
      if (!resolved) return this.abandon();
      this.busy = false;
      notify({
        title: "Copy mode",
        body: "hjkl / arrows · v select · y copy · Esc quit",
        level: "info",
        timeout: 2500,
      });
      this.pump();
    });
  }

  selection() {
    const entry = terminals().find((t) => t.address === this.terminal);
    if (entry?.selection) return entry.selection;
    const current = focused();
    return current?.terminal === this.terminal ? current.selection : null;
  }

  leave() {
    this.closed = true;
    const overlay = props()?.overlay;
    if (overlay) closeOverlay(overlay);
  }

  abandon() {
    notify({ title: "Copy mode", body: "No terminal selection available", level: "warning", timeout: 2000 });
    this.leave();
  }

  poll(check, timeout, done) {
    const started = Date.now();
    const tick = () => {
      if (this.closed) return;
      const result = check();
      if (result || Date.now() - started >= timeout) return done(result);
      this.cx.timer.after(POLL_MS, tick);
    };
    tick();
  }

  enqueue(action) {
    this.pending.push(action);
    this.pump();
  }

  pump() {
    if (this.busy || this.closed) return;
    const action = this.pending.shift();
    if (!action) return;
    this.busy = true;
    this.execute(action, () => {
      this.busy = false;
      this.pump();
    });
  }

  execute(action, done) {
    if (action === "select") {
      this.toggleSelect();
      return done();
    }
    if (action === "copy") {
      this.copy();
      return done();
    }
    if (action === "escape") {
      this.escape();
      return done();
    }
    if (action === "quit") {
      this.quit();
      return done();
    }
    if (WORD_MOTIONS.includes(action)) {
      this.word(action, done);
      return;
    }
    this.move(action, done);
  }

  word(action, done) {
    const before = this.selection();
    if (!before) return this.abandon();
    const big = action === action.toUpperCase();
    const motion = action.toLowerCase();
    const reader = makeReader(this.terminal, big);
    const startRow = reader.rowAt(before.end.row);
    if (!startRow) return done();
    const start = { row: before.end.row, idx: cellIndexAt(startRow, before.end.col) };
    const targetPos = motion === "w"
      ? wordForward(reader, start)
      : motion === "b"
        ? wordBackward(reader, start)
        : wordEnd(reader, start);
    if (!targetPos || targetPos.idx < 0) return done();
    const targetRow = reader.rowAt(targetPos.row);
    if (!targetRow) return done();
    const target = { row: targetPos.row, col: targetRow.cells[targetPos.idx].col };
    if (sameCell(target, before.end)) return done();
    const anchor = this.selecting ? before.start : target;
    run("terminal.select", { terminal: this.terminal, at: anchor, to: target });
    this.poll(() => {
      const sel = this.selection();
      if (!sel) return null;
      return sameCell(sel.start, anchor) && sameCell(sel.end, target) ? sel : null;
    }, SETTLE_MS, (sel) => {
      if (this.closed) return;
      if (!sel && !this.selection()) return this.abandon();
      done();
    });
  }

  move(direction, done) {
    const before = this.selection();
    if (!before) return this.abandon();
    run("terminal.adjust_selection", { terminal: this.terminal, direction });
    this.poll(() => {
      const sel = this.selection();
      if (!sel) return null;
      return sameCell(sel.end, before.end) ? null : sel;
    }, SETTLE_MS, (after) => {
      if (this.closed) return;
      const current = after ?? this.selection();
      if (!current) return this.abandon();
      if (!this.selecting) run("terminal.select", { terminal: this.terminal, at: current.end });
      done();
    });
  }

  toggleSelect() {
    if (this.selecting) {
      this.selecting = false;
      const sel = this.selection();
      if (sel) run("terminal.select", { terminal: this.terminal, at: sel.end });
      return;
    }
    this.selecting = true;
  }

  copy() {
    if (!this.selecting) return;
    if (!this.selection()) return this.abandon();
    run("terminal.copy");
    run("terminal.clear_selection", { terminal: this.terminal });
    notify({ title: "Copy mode", body: "Copied selection", level: "success", timeout: 1800 });
    this.leave();
  }

  quit() {
    run("terminal.clear_selection", { terminal: this.terminal });
    this.leave();
  }

  escape() {
    if (this.selecting) {
      this.selecting = false;
      const sel = this.selection();
      if (sel) run("terminal.select", { terminal: this.terminal, at: sel.end });
      return;
    }
    this.quit();
  }

  key(e, cx) {
    cx.stop_propagation();
    const m = e.modifiers;
    if (e.key === "escape") return this.enqueue("escape");
    if (m.control && !m.alt && !m.platform) {
      if (e.key === "u") return this.enqueue("page_up");
      if (e.key === "d") return this.enqueue("page_down");
      return;
    }
    if (m.control || m.alt || m.platform) return;
    const baseKey = e.key === " " ? "space" : e.key;
    const key = m.shift && baseKey.length === 1
      ? (e.key_char && e.key_char.length === 1 ? e.key_char : baseKey.toUpperCase())
      : baseKey;
    if (m.shift && !WORD_MOTIONS.includes(key)) return;
    const direction = MOVES[key];
    if (direction) return this.enqueue(direction);
    if (WORD_MOTIONS.includes(key)) return this.enqueue(key);
    if (key === "v" || key === "space") return this.enqueue("select");
    if (key === "y" || key === "enter") return this.enqueue("copy");
    if (key === "q") return this.enqueue("quit");
  }

  render() {
    return div().size(1).track_focus(this.handle).on_key_down((e, cx) => this.key(e, cx));
  }
}
