// TUI-parity bindings. Direct fast paths (alt-enter splits, alt-escape close)
// live in keys.json; this list is the prefix map from the herdr TUI config.
export const BINDINGS = [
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

export function forwardKey(e, key) {
  if (["enter", "tab", "backspace", "left", "right", "up", "down", "space"].includes(e.key)) return e.key;
  if (key === " ") return "space";
  if (/^[A-Z]$/.test(key)) return `shift+${key.toLowerCase()}`;
  if (key.length === 1 && "abcdefghijklmnopqrstuvwxyz0123456789`\\[],=-.';/".includes(key)) return key === "\\" ? "backslash" : key;
  return null;
}

export function keyAction(e, { goto = false, repeat = false } = {}) {
  const m = e.modifiers;
  if (e.key === "escape") return { type: "dismiss" };
  if (m.control && e.key === "space") return { type: "send-prefix" };
  const plain = !m.control && !m.alt && !m.platform;
  const isLetter = e.key.length === 1 && /[a-zA-Z]/.test(e.key);
  const key = plain ? (e.key_char ?? (m.shift && isLetter ? e.key.toUpperCase() : e.key)) : e.key;
  // A shifted letter is its own binding (N ≠ n): match only the letter's
  // case, not the raw key. Shifted punctuation keeps both spellings (Shift+[
  // types `{` but still binds as `[`).
  const chars = plain ? (isLetter ? [key] : [key, e.key]) : [];
  const has = (k) => chars.includes(k);
  if (goto) {
    if (plain && /^[1-9]$/.test(key)) return { type: "select-space", index: Number(key) };
    return { type: "open-picker" };
  }
  if (has("w")) return { type: "goto" };
  if (has("?")) return { type: "toggle-all" };
  const binding = BINDINGS.find((b) => has(b[0]));
  if (!binding) {
    const forwarded = repeat && plain && forwardKey(e, key);
    if (forwarded) return { type: "forward", key: forwarded };
    return { type: "dismiss" };
  }
  const [, , command, args = {}, repeatable = false] = binding;
  return { type: "run", command, args, repeatable };
}
