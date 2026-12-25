import assert from "node:assert/strict";
import { describe, mock, test } from "node:test";
import { followPartner } from "./partners.ts";

const links = { tours: "https://partner.example/s?q={place}" };
const tripId = "10000000-0000-4000-8000-000000000001";

describe("followPartner", () => {
  test("counts the press and goes to the town", async () => {
    const record = mock.fn(async () => {});
    const url = await followPartner(
      { tripId, kind: "tours", place: "kazbegi" },
      { links, record },
    );
    assert.equal(url, "https://partner.example/s?q=Kazbegi");
    assert.deepEqual(record.mock.calls[0]?.arguments, [
      { tripId, kind: "tours", place: "kazbegi" },
    ]);
  });

  test("a town we do not know is neither kept nor passed on", async () => {
    const record = mock.fn(async () => {});
    const url = await followPartner(
      { tripId, kind: "tours", place: "<script>" },
      { links, record },
    );
    assert.equal(url, "https://partner.example/s?q=Georgia");
    assert.deepEqual(record.mock.calls[0]?.arguments, [
      { tripId, kind: "tours", place: null },
    ]);
  });

  test("goes nowhere, uncounted, when no partner is set", async () => {
    const record = mock.fn(async () => {});
    assert.equal(
      await followPartner({ tripId, kind: "car" }, { links, record }),
      null,
    );
    assert.equal(record.mock.callCount(), 0);
  });

  test("still goes when the count fails", async (t) => {
    t.mock.method(console, "error", () => {});
    const record = async () => {
      throw new Error("database is down");
    };
    assert.equal(
      await followPartner({ tripId, kind: "tours" }, { links, record }),
      "https://partner.example/s?q=Georgia",
    );
  });
});
