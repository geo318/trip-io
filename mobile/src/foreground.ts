// Coming back to the app. A phone keeps a screen for hours in the background,
// and what was on it is then a claim about the past. Pure: React Native's
// AppState is passed in, so the root package's tests can run it
// (src/mobile-foreground.test.ts).

/** The part of React Native's AppState this reads. */
export type AppStates<S extends string = string> = {
  currentState: S;
  addEventListener(
    type: "change",
    listener: (state: S) => void,
  ): { remove(): void };
};

/**
 * Run something each time the app returns from the background. A glance at the
 * control centre, or a system prompt over the app, makes it "inactive" and not
 * away, so those do not count. Returns the unsubscribe.
 */
export function onForeground<S extends string>(
  app: AppStates<S>,
  run: () => void,
): () => void {
  let away = app.currentState === "background";
  const subscription = app.addEventListener("change", (state) => {
    if (state === "background") {
      away = true;
    } else if (state === "active" && away) {
      away = false;
      run();
    }
  });
  return () => subscription.remove();
}
