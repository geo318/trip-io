// One pass of the watch from the command line: the clock GitHub Actions runs
// (.github/workflows/watch.yml), and a way to run a pass by hand.
//
//   APP_URL=… CRON_SECRET=… node scripts/watch/run-pass.ts hourly|morning
//
// The repository is public, and so are its Actions logs. A stage's report can
// name trips, so only the stage and its status are printed, never the body.

import { runHourly, runMorningPass } from "../../src/trigger/passes.ts";
import { publicCaller } from "./public-caller.ts";

const passes = { hourly: runHourly, morning: runMorningPass };
const name = process.argv[2];
if (name !== "hourly" && name !== "morning") {
  console.error("Usage: node scripts/watch/run-pass.ts hourly|morning");
  process.exit(2);
}

const { APP_URL, CRON_SECRET } = process.env;
if (!APP_URL || !CRON_SECRET) {
  console.error("APP_URL and CRON_SECRET must both be set.");
  process.exit(2);
}

try {
  await passes[name](publicCaller({ base: APP_URL, secret: CRON_SECRET }));
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
