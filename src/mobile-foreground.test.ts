import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { onForeground } from "../mobile/src/foreground.ts";

// When the Expo app reads its screen again (mobile/src/foreground.ts).

function phone(currentState = "active") {
  const listeners = new Set<(state: string) => void>();
  return {
    currentState,
    addEventListener(_: "change", listener: (state: string) => void) {
      listeners.add(listener);
      return { remove: () => void listeners.delete(listener) };
    },
    go(...states: string[]) {
      for (const state of states) for (const tell of listeners) tell(state);
    },
  };
}

describe("returning to the app", () => {
  test("runs once for each return from the background", () => {
    const app = phone();
    let runs = 0;
    onForeground(app, () => runs++);
    app.go("inactive", "background", "inactive", "active");
    assert.equal(runs, 1);
    app.go("background", "active");
    assert.equal(runs, 2);
  });

  test("a system prompt over the app is not a return", () => {
    const app = phone();
    let runs = 0;
    onForeground(app, () => runs++);
    app.go("inactive", "active");
    assert.equal(runs, 0);
  });

  test("an app started in the background returns when it is opened", () => {
    const app = phone("background");
    let runs = 0;
    onForeground(app, () => runs++);
    app.go("active");
    assert.equal(runs, 1);
  });

  test("stops when it is told to", () => {
    const app = phone();
    let runs = 0;
    const stop = onForeground(app, () => runs++);
    stop();
    app.go("background", "active");
    assert.equal(runs, 0);
  });
});
