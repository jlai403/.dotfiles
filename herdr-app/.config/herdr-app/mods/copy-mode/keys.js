export const MOVES = {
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
export const WORD_MOTIONS = ["w", "b", "e", "W", "B", "E"];

export function copyKeyAction(e) {
  const m = e.modifiers;
  if (e.key === "escape") return "escape";
  if (m.control && !m.alt && !m.platform) {
    if (e.key === "u") return "page_up";
    if (e.key === "d") return "page_down";
    return null;
  }
  if (m.control || m.alt || m.platform) return null;
  const baseKey = e.key === " " ? "space" : e.key;
  const key = m.shift && baseKey.length === 1
    ? (e.key_char && e.key_char.length === 1 ? e.key_char : baseKey.toUpperCase())
    : baseKey;
  if (m.shift && !WORD_MOTIONS.includes(key)) return null;
  const direction = MOVES[key];
  if (direction) return direction;
  if (WORD_MOTIONS.includes(key)) return key;
  if (key === "v" || key === "space") return "select";
  if (key === "y" || key === "enter") return "copy";
  if (key === "q") return "quit";
  return null;
}
