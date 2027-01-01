export const DIRECTIONS = {
  h: "left",
  j: "down",
  k: "up",
  l: "right",
  left: "left",
  down: "down",
  up: "up",
  right: "right",
};

export function resizeDirection(e) {
  if (e.key === "escape") return null;
  const m = e.modifiers;
  const plain = !m.control && !m.alt && !m.platform;
  return plain ? DIRECTIONS[e.key] ?? null : null;
}
