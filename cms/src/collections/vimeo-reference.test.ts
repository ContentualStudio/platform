import assert from "node:assert/strict";
import test from "node:test";
import {
  normaliseVimeoReference,
  validateVimeoReference,
} from "./vimeo-reference";

test("Vimeo share links normalise to id/hash", () => {
  assert.equal(normaliseVimeoReference("https://vimeo.com/1248216486/abc123DEF4"), "1248216486/abc123DEF4");
  assert.equal(normaliseVimeoReference("vimeo.com/1248216486/abc123?share=copy"), "1248216486/abc123");
  assert.equal(normaliseVimeoReference("https://player.vimeo.com/video/1248216486?h=abc123&badge=0"), "1248216486/abc123");
  assert.equal(normaliseVimeoReference("https://vimeo.com/1248216486"), "1248216486");
  assert.equal(normaliseVimeoReference(" 1248216486/abc123 "), "1248216486/abc123");
  assert.equal(normaliseVimeoReference(""), null);
});

test("Vimeo reference validation", () => {
  assert.equal(validateVimeoReference("1248216486/abc123"), true);
  assert.equal(validateVimeoReference("1248216486"), true);
  assert.equal(validateVimeoReference(null), true);
  assert.notEqual(validateVimeoReference("https://youtube.com/watch?v=x"), true);
});
