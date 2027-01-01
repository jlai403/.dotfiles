import { test } from "node:test";
import assert from "node:assert/strict";
import { keyAction, forwardKey } from "../.config/herdr-app/mods/tmux-prefix/keys.js";

const ev = (key, { shift = false, control = false, alt = false, platform = false, key_char } = {}) => ({
  key,
  key_char: key_char ?? (shift && key.length === 1 ? key.toUpperCase() : key),
  modifiers: { shift, control, alt, platform },
});

const state = (extra = {}) => ({ goto: false, repeat: false, ...extra });

test("tmux-prefix", async (t) => {
  await t.test("shifted letters bind to the uppercase action", () => {
    assert.deepEqual(keyAction(ev("n", { shift: true }), state()), {
      type: "run",
      command: "space.new",
      args: {},
      repeatable: false,
    });
    assert.equal(keyAction(ev("p", { shift: true }), state()).command, "tab.prev");
    assert.equal(keyAction(ev("j", { shift: true }), state()).command, "space.next");
    assert.equal(keyAction(ev("k", { shift: true }), state()).command, "space.prev");
    assert.equal(keyAction(ev("w", { shift: true }), state()).command, "space.rename");
    assert.equal(keyAction(ev("d", { shift: true }), state()).command, "space.close");
    assert.equal(keyAction(ev("t", { shift: true }), state()).command, "tab.rename");
  });

  await t.test("unshifted letters bind to the lowercase action", () => {
    assert.equal(keyAction(ev("n"), state()).command, "tab.next");
    assert.equal(keyAction(ev("p"), state()).command, "app.palette");
    assert.deepEqual(keyAction(ev("c"), state()), {
      type: "run",
      command: "tab.new",
      args: {},
      repeatable: false,
    });
    assert.deepEqual(keyAction(ev("h"), state()).command, "pane.split");
    assert.equal(keyAction(ev("j"), state()).command, "pane.go");
  });

  await t.test("shifted punctuation keeps the unshifted symbol binding", () => {
    assert.deepEqual(keyAction(ev("[", { shift: true, key_char: "{" }), state()), {
      type: "run",
      command: "mod.open",
      args: { name: "copy-mode" },
      repeatable: false,
    });
    assert.deepEqual(keyAction(ev("/", { shift: true, key_char: "?" }), state()), {
      type: "toggle-all",
    });
  });

  await t.test("w enters goto mode, digits select, other keys open the picker", () => {
    assert.deepEqual(keyAction(ev("w"), state()), { type: "goto" });
    assert.deepEqual(keyAction(ev("3"), state({ goto: true })), {
      type: "select-space",
      index: 3,
    });
    assert.deepEqual(keyAction(ev("x"), state({ goto: true })), { type: "open-picker" });
    assert.deepEqual(keyAction(ev("w", { shift: true }), state({ goto: true })), {
      type: "open-picker",
    });
  });

  await t.test("repeatable bindings forward unbound keys only while repeating", () => {
    assert.deepEqual(keyAction(ev("a"), state({ repeat: true })), { type: "forward", key: "a" });
    assert.deepEqual(keyAction(ev("a", { shift: true }), state({ repeat: true })), {
      type: "forward",
      key: "shift+a",
    });
    assert.deepEqual(keyAction(ev("a"), state({ repeat: false })), { type: "dismiss" });
    assert.deepEqual(keyAction(ev("a", { control: true }), state({ repeat: true })), {
      type: "dismiss",
    });
  });

  await t.test("escape dismisses and ctrl+space resends the prefix", () => {
    assert.deepEqual(keyAction(ev("escape"), state()), { type: "dismiss" });
    assert.deepEqual(keyAction(ev("space", { control: true, key_char: " " }), state()), {
      type: "send-prefix",
    });
  });

  await t.test("modified chords do not trigger plain bindings", () => {
    assert.deepEqual(keyAction(ev("n", { control: true }), state()), { type: "dismiss" });
    assert.deepEqual(keyAction(ev("n", { alt: true }), state()), { type: "dismiss" });
    assert.deepEqual(keyAction(ev("n", { platform: true }), state()), { type: "dismiss" });
  });

  await t.test("forwardKey formats keys for the terminal", () => {
    assert.equal(forwardKey(ev("a"), "a"), "a");
    assert.equal(forwardKey(ev("a", { shift: true }), "A"), "shift+a");
    assert.equal(forwardKey(ev(" "), " "), "space");
    assert.equal(forwardKey(ev("space"), "space"), "space");
    assert.equal(forwardKey(ev("enter"), "enter"), "enter");
    assert.equal(forwardKey(ev("\\"), "\\"), "backslash");
    assert.equal(forwardKey(ev("f5"), "f5"), null);
  });
});
