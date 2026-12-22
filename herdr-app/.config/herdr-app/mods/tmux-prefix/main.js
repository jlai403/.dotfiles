import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { closeOverlay, focused, hc, nextCommand, props, run, theme } from "herdr";

// Vendored from herdrdev/herdr-layout-examples tmux-prefix (Apache-2.0),
// customized for TUI parity: prefix is Ctrl+Space (as in the herdr TUI
// config), bindings mirror the TUI keymap. Upstream default was Ctrl+B.
// w/g are the TUI's workspace_picker/goto defaults — the GUI analog is the
// built-in picker mod (go-to space/tab/agent). Upstream mapped w to a
// command palette; herdr's TUI has no palette key.
// Only repeatable actions start a timer: the first key after the prefix
// can take as long as you like.
const REPEAT_MS = 500;
const PREFIX_LABEL = "Ctrl+Space";
// TUI-parity bindings. Direct fast paths (alt-enter splits, alt-escape close)
// live in keys.json; this list is the prefix map from the herdr TUI config.
const BINDINGS = [
  ["c", "New tab", "tab.new"],
  ["v", "Split right", "pane.split", { direction: "right" }],
  ["h", "Split down", "pane.split", { direction: "down" }],
  ["x", "Close pane", "pane.close"],
  ["n", "Next tab", "tab.next"],
  ["p", "Command palette", "app.palette"],
  ["P", "Previous tab", "tab.prev"],
  ["h", "Focus left", "pane.go", { direction: "left" }, true],
  ["j", "Focus down", "pane.go", { direction: "down" }, true],
  ["k", "Focus up", "pane.go", { direction: "up" }, true],
  ["l", "Focus right", "pane.go", { direction: "right" }, true],
  ["left", "Focus left", "pane.go", { direction: "left" }, true],
  ["down", "Focus down", "pane.go", { direction: "down" }, true],
  ["up", "Focus up", "pane.go", { direction: "up" }, true],
  ["right", "Focus right", "pane.go", { direction: "right" }, true],
  ["J", "Next space", "space.next", {}, true],
  ["K", "Previous space", "space.prev", {}, true],
  ["z", "Zoom pane", "pane.zoom"],
  ["[", "Copy mode", "mod.open", { name: "copy-mode" }],
  // TUI parity: resize_mode is prefix+r, then hjkl/arrows. A frameless 1×1
  // mod holds the keys and the app's toast names the mode — no panel.
  ["r", "Resize pane · hjkl/arrows", "mod.open", { name: "resize-jl" }],
  // TUI parity: workspace_picker is prefix+w, then a digit jumps to space N.
  // w starts a short goto mode here: 1–9 select spaces, any other key falls
  // back to the built-in picker mod for by-name lookup. g stays a picker.
  ["w", "Goto space · digits 1–9 (other keys → picker)", null],
  ["g", "Go to space or tab", "mod.open", { name: "picker" }],
  ["q", "Detach (close window)", "window.close"],
  ["N", "New space", "space.new"],
  ["W", "Rename space", "space.rename"],
  ["D", "Close space", "space.close"],
  ["T", "Rename tab", "tab.rename"],
  ...Array.from({ length: 10 }, (_, i) => [String(i), `Tab ${i === 0 ? 10 : i}`, "tab.select", { index: i === 0 ? 10 : i }]),
];

function forwardKey(e, key) {
  if (["enter", "tab", "backspace", "left", "right", "up", "down", "space"].includes(e.key)) return e.key;
  if (key === " ") return "space";
  if (/^[A-Z]$/.test(key)) return `shift+${key.toLowerCase()}`;
  if (key.length === 1 && "abcdefghijklmnopqrstuvwxyz0123456789`\\[],=-.';/".includes(key)) return key === "\\" ? "backslash" : key;
  return null;
}

export default class TmuxPrefix extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.repeat = false;
    this.generation = 0;
    this.goto = false;
    this.all = false;
    // The mod-specific key binding beats the global opener while we're open.
    cx.spawn(async (cx) => {
      for (;;) {
        await nextCommand();
        this.sendPrefix(cx);
      }
    });
  }

  dismiss() {
    closeOverlay(props().overlay);
  }

  send(key, cx) {
    this.generation++;
    const terminal = focused()?.terminal;
    if (!terminal) return this.dismiss();
    // hc starts its subprocess at the call, before closing cancels this view's tasks.
    const pending = hc(["keys", terminal, key]);
    cx.spawn(async () => {
      const result = await pending;
      if (result.code !== 0) console.log(`tmux-prefix: ${result.stderr}`);
    });
    this.dismiss();
  }

  sendPrefix(cx) {
    this.send("ctrl+space", cx);
  }

  key(e, cx) {
    cx.stop_propagation();
    const m = e.modifiers;
    if (e.key === "escape") return this.dismiss();
    if (m.control && e.key === "space") return this.sendPrefix(cx);
    const plain = !m.control && !m.alt && !m.platform;
    const key = plain ? (e.key_char ?? (m.shift && e.key.length === 1 ? e.key.toUpperCase() : e.key)) : e.key;
    const chars = plain ? [key, e.key, m.shift && e.key.length === 1 ? e.key.toUpperCase() : e.key] : [];
    const has = (k) => chars.includes(k);
    // Goto mode (prefix+w): digit jumps to that space; anything else hands the
    // rest of the chord to the picker mod.
    if (this.goto) {
      this.generation++;
      this.dismiss();
      if (plain && /^[1-9]$/.test(key)) return run("space.select", { index: Number(key) });
      return run("mod.open", { name: "picker" });
    }
    // Resize mode lives in its own frameless mod (resize-jl): `r` is a normal
    // binding below, so nothing here renders while resizing.
    if (has("w")) {
      this.repeat = false;
      this.goto = true;
      const generation = ++this.generation;
      cx.timer.after(REPEAT_MS, () => {
        if (this.generation === generation) this.dismiss();
      });
      cx.notify();
      return;
    }
    if (has("?")) {
      this.all = !this.all;
      this.repeat = false;
      this.generation++;
      cx.notify();
      return;
    }
    const binding = BINDINGS.find((b) => has(b[0]));
    if (!binding) {
      const forwarded = this.repeat && plain && forwardKey(e, key);
      if (forwarded) return this.send(forwarded, cx);
      return this.dismiss();
    }
    const [, , command, args = {}, repeatable = false] = binding;
    if (!repeatable) this.dismiss();
    run(command, args);
    if (repeatable) {
      this.repeat = true;
      const generation = ++this.generation;
      cx.timer.after(REPEAT_MS, () => {
        if (this.generation === generation) this.dismiss();
      });
      cx.notify();
    }
  }

  render() {
    const t = theme();
    const rows = this.all ? BINDINGS : BINDINGS.filter(([key]) => !["left", "right", "up", "down"].includes(key) && !/^\d$/.test(key));
    return v_flex().id("tmux-prefix").track_focus(this.handle)
      .on_key_down((e, cx) => this.key(e, cx))
      .p(14).gap(8).bg(t.popover).text_color(t.foreground).text_size(12)
      .child(h_flex().justify_between().child(div().font_semibold().child(
        this.goto ? "Goto space · 1–9 (else picker)" : this.repeat ? `Repeat · ${REPEAT_MS} ms` : `${PREFIX_LABEL} · waiting for a key`))
        .child(div().text_color(t.muted).child("Esc cancel · ^Space send prefix")))
      .child(v_flex().h(320).min_h(0).overflow_y_scrollbar().children(rows.map(([key, label, , , repeatable]) =>
        h_flex().h(20).flex_none().items_center().gap(12).child(div().w(40).text_color(t.accent).child(key))
          .child(div().flex_1().child(label)).child(div().text_color(t.dim).child(repeatable ? "repeat" : "")))))
      .child(div().text_color(t.muted).child("0–9 tabs (0 = 10) · arrows focus · r resize · w goto space · g picker · ? all bindings"));
  }
}
