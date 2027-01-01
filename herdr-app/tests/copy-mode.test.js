import { test } from "node:test";
import assert from "node:assert/strict";
import { copyKeyAction } from "../.config/herdr-app/mods/copy-mode/keys.js";

const ev = (key, { shift = false, control = false, alt = false, platform = false, key_char } = {}) => ({
  key,
  key_char: key_char ?? (shift && key.length === 1 ? key.toUpperCase() : key),
  modifiers: { shift, control, alt, platform },
});

test("copy-mode", async (t) => {
  await t.test("escape asks to drop the selection or quit", () => {
    assert.equal(copyKeyAction(ev("escape")), "escape");
  });

  await t.test("ctrl+u and ctrl+d page", () => {
    assert.equal(copyKeyAction(ev("u", { control: true })), "page_up");
    assert.equal(copyKeyAction(ev("d", { control: true })), "page_down");
    assert.equal(copyKeyAction(ev("x", { control: true })), null);
  });

  await t.test("hjkl and arrows map to selection adjustments", () => {
    assert.equal(copyKeyAction(ev("h")), "left");
    assert.equal(copyKeyAction(ev("left")), "left");
    assert.equal(copyKeyAction(ev("j")), "down");
    assert.equal(copyKeyAction(ev("down")), "down");
    assert.equal(copyKeyAction(ev("k")), "up");
    assert.equal(copyKeyAction(ev("up")), "up");
    assert.equal(copyKeyAction(ev("l")), "right");
    assert.equal(copyKeyAction(ev("right")), "right");
    assert.equal(copyKeyAction(ev("pageup")), "page_up");
    assert.equal(copyKeyAction(ev("pagedown")), "page_down");
    assert.equal(copyKeyAction(ev("home")), "line_start");
    assert.equal(copyKeyAction(ev("end")), "line_end");
    assert.equal(copyKeyAction(ev("0")), "line_start");
  });

  await t.test("v and space toggle selection", () => {
    assert.equal(copyKeyAction(ev("v")), "select");
    assert.equal(copyKeyAction(ev(" ")), "select");
  });

  await t.test("y and enter copy, q quits", () => {
    assert.equal(copyKeyAction(ev("y")), "copy");
    assert.equal(copyKeyAction(ev("enter")), "copy");
    assert.equal(copyKeyAction(ev("q")), "quit");
  });

  await t.test("shifted letters are word motions", () => {
    assert.equal(copyKeyAction(ev("w", { shift: true })), "W");
    assert.equal(copyKeyAction(ev("b", { shift: true })), "B");
    assert.equal(copyKeyAction(ev("e", { shift: true })), "E");
    assert.equal(copyKeyAction(ev("w", { shift: true, key_char: undefined })), "W");
    assert.equal(copyKeyAction(ev("w")), "w");
    assert.equal(copyKeyAction(ev("b")), "b");
    assert.equal(copyKeyAction(ev("e")), "e");
  });

  await t.test("shifted non-motion keys are ignored", () => {
    assert.equal(copyKeyAction(ev("h", { shift: true })), null);
    assert.equal(copyKeyAction(ev("y", { shift: true })), null);
    assert.equal(copyKeyAction(ev("v", { shift: true })), null);
  });

  await t.test("modified chords and unknown keys are ignored", () => {
    assert.equal(copyKeyAction(ev("h", { alt: true })), null);
    assert.equal(copyKeyAction(ev("h", { platform: true })), null);
    assert.equal(copyKeyAction(ev("z")), null);
    assert.equal(copyKeyAction(ev("f1")), null);
  });
});
