import { test } from "node:test";
import assert from "node:assert/strict";
import { resizeDirection } from "../.config/herdr-app/mods/resize-jl/keys.js";

const ev = (key, { shift = false, control = false, alt = false, platform = false } = {}) => ({
  key,
  key_char: shift && key.length === 1 ? key.toUpperCase() : key,
  modifiers: { shift, control, alt, platform },
});

test("resize-jl", async (t) => {
  await t.test("hjkl and arrows map to resize directions", () => {
    assert.equal(resizeDirection(ev("h")), "left");
    assert.equal(resizeDirection(ev("j")), "down");
    assert.equal(resizeDirection(ev("k")), "up");
    assert.equal(resizeDirection(ev("l")), "right");
    assert.equal(resizeDirection(ev("left")), "left");
    assert.equal(resizeDirection(ev("down")), "down");
    assert.equal(resizeDirection(ev("up")), "up");
    assert.equal(resizeDirection(ev("right")), "right");
  });

  await t.test("escape and unbound keys leave the mode", () => {
    assert.equal(resizeDirection(ev("escape")), null);
    assert.equal(resizeDirection(ev("x")), null);
  });

  await t.test("modified chords and unknown keys leave the mode", () => {
    assert.equal(resizeDirection(ev("h", { control: true })), null);
    assert.equal(resizeDirection(ev("h", { alt: true })), null);
    assert.equal(resizeDirection(ev("h", { platform: true })), null);
  });
});
