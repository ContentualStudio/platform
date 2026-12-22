import * as assert from "node:assert/strict";
import { test } from "node:test";
import { AvatarStoreService } from "./avatar-store.service";

const store = new AvatarStoreService(
  {} as never,
  {
    get: (key: string) =>
      key === "auth.publicUrl" ? "https://www.example.com/api-proxy" : undefined,
  } as never,
);

test("an avatar saved under an old host is served from the current one", () => {
  assert.equal(
    store.currentUrl("https://old.example.com/api-proxy/profile/me/avatar?v=0123456789abcdef"),
    "https://www.example.com/api-proxy/profile/me/avatar?v=0123456789abcdef",
  );
});

test("provider pictures and missing pictures are left alone", () => {
  const google = "https://lh3.googleusercontent.com/a/portrait";

  assert.equal(store.currentUrl(google), google);
  assert.equal(store.currentUrl(null), null);
});
