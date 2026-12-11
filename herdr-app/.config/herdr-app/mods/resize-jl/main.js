// TUI-parity resize mode (prefix+r → hjkl/arrows), but with no panel: the
// overlay is a frameless 1×1 window that only holds the keyboard, and the
// app's toast states the mode. Opened by the tmux-prefix mod's `r` binding.
import { View, div } from "gpui-kit";
import { notify, props, closeOverlay, run } from "herdr";

const IDLE_MS = 1500;
// Re-post the toast only after this long, so a burst of taps stays one toast.
const TOAST_MS = 2500;
const DIRECTIONS = {
  h: "left",
  j: "down",
  k: "up",
  l: "right",
  left: "left",
  down: "down",
  up: "up",
  right: "right",
};

export default class ResizeMode extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.generation = 0;
    this.toast();
    this.arm(cx);
  }

  toast() {
    this.toastedAt = Date.now();
    notify({ title: "Resize mode", body: "hjkl / arrows · Esc to exit", level: "info", timeout: TOAST_MS });
  }

  // Leave the mode after IDLE_MS without a resize key, unless one resets it.
  arm(cx) {
    const generation = ++this.generation;
    cx.timer.after(IDLE_MS, () => {
      if (this.generation === generation) this.leave();
    });
  }

  leave() {
    closeOverlay(props().overlay);
  }

  key(e, cx) {
    cx.stop_propagation();
    if (e.key === "escape") return this.leave();
    const m = e.modifiers;
    const plain = !m.control && !m.alt && !m.platform;
    const direction = plain ? DIRECTIONS[e.key] : undefined;
    if (!direction) return this.leave();
    run("pane.resize", { direction });
    if (Date.now() - this.toastedAt > TOAST_MS) this.toast();
    this.arm(cx);
  }

  render() {
    return div().size(1).track_focus(this.handle).on_key_down((e, cx) => this.key(e, cx));
  }
}
