import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { closeOverlay, focused, hc, nextCommand, props, run, theme } from "herdr";
import { BINDINGS, keyAction } from "./keys.js";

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
    const action = keyAction(e, { goto: this.goto, repeat: this.repeat });
    if (action.type === "dismiss") return this.dismiss();
    if (action.type === "send-prefix") return this.sendPrefix(cx);
    // Goto mode (prefix+w): digit jumps to that space; anything else hands the
    // rest of the chord to the picker mod.
    if (action.type === "select-space") {
      this.generation++;
      this.dismiss();
      return run("space.select", { index: action.index });
    }
    if (action.type === "open-picker") {
      this.generation++;
      this.dismiss();
      return run("mod.open", { name: "picker" });
    }
    // Resize mode lives in its own frameless mod (resize-jl): `r` is a normal
    // binding below, so nothing here renders while resizing.
    if (action.type === "goto") {
      this.repeat = false;
      this.goto = true;
      const generation = ++this.generation;
      cx.timer.after(REPEAT_MS, () => {
        if (this.generation === generation) this.dismiss();
      });
      cx.notify();
      return;
    }
    if (action.type === "toggle-all") {
      this.all = !this.all;
      this.repeat = false;
      this.generation++;
      cx.notify();
      return;
    }
    if (action.type === "forward") return this.send(action.key, cx);
    const { command, args, repeatable } = action;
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
