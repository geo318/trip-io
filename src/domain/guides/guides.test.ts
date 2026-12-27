import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { describe, test } from "node:test";
import { guideProblems, guideSchema } from "./guide.ts";
import { guides } from "./index.ts";

// The published guides against their shape and their own rules. A guide names a
// source for every fact, and none of them is one we have no permission to use.

/** Sites whose content we may not publish (docs/route-guides.md). */
const NOT_OURS = ["georgiantravelguide.com", "tripadvisor.", "google."];

describe("route guides", () => {
  for (const guide of guides) {
    test(`${guide.slug} is sound`, () => {
      assert.deepEqual(guideProblems(guideSchema.parse(guide)), []);
    });

    test(`${guide.slug} rests on nothing we may not use`, () => {
      const hosts = guide.sources.map((s) => new URL(s.url).hostname);
      assert.deepEqual(
        hosts.filter((h) => NOT_OURS.some((site) => h.includes(site))),
        [],
      );
    });
  }

  test("no two share an address, a title or a summary", () => {
    for (const key of ["slug", "title", "summary"] as const) {
      assert.equal(new Set(guides.map((g) => g[key])).size, guides.length);
    }
  });

  test("every guide that is written is published", () => {
    const own = new Set(["guide.ts", "index.ts", "months.ts"]);
    const written = readdirSync(import.meta.dirname)
      .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
      .filter((f) => !own.has(f))
      .map((f) => f.replace(/\.ts$/, ""));
    assert.deepEqual(written.sort(), guides.map((g) => g.slug).sort());
  });
});
