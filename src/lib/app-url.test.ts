import assert from "node:assert/strict";
import { test } from "node:test";
import { appUrl } from "./app-url.ts";

test("an origin, with or without its trailing slash", () => {
  assert.equal(appUrl("https://trip.example")?.href, "https://trip.example/");
  assert.equal(appUrl("https://trip.example/")?.href, "https://trip.example/");
});

test("nothing, rather than a wrong link, when it is not a web address", () => {
  for (const value of ["", "trip.example", "localhost:3000", "/trips"]) {
    assert.equal(appUrl(value), undefined, value);
  }
});
