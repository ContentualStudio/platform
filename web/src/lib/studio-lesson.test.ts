import { test } from "node:test";
import * as assert from "node:assert/strict";
import { safeContentUrl, vimeoPlayerUrl } from "./studio-lesson";

test("content URLs reject executable and protocol-relative links", () => {
  assert.equal(safeContentUrl("javascript:alert(1)"), null);
  assert.equal(safeContentUrl("//evil.example/file"), null);
  assert.equal(
    safeContentUrl("https://cdn.example/file.pdf"),
    "https://cdn.example/file.pdf",
  );
});
test("Vimeo embeds accept only video references and suppress branding", () => {
  assert.equal(vimeoPlayerUrl("not-a-video"), null);
  assert.equal(
    vimeoPlayerUrl("12345")?.includes("title=0&byline=0&portrait=0"),
    true,
  );
});

test("programme videos hide Vimeo controls and preserve the unlisted hash", () => {
  const url = new URL(vimeoPlayerUrl("12345/abc123", true)!);
  assert.equal(url.searchParams.get("controls"), "0");
  assert.equal(url.searchParams.get("h"), "abc123");
  assert.equal(new URL(vimeoPlayerUrl("12345")!).searchParams.get("controls"), null);
});
