import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { HTTPException } from "hono/http-exception";
import { briefings } from "./routes/briefings";
import { cron } from "./routes/cron";
import { curation } from "./routes/curation";
import { devices } from "./routes/devices";
import { enrichment } from "./routes/enrichment";
import { interventions } from "./routes/interventions";
import { ops } from "./routes/ops";
import { places } from "./routes/places";
import { route } from "./routes/route";
import { saved } from "./routes/saved";
import { telegram } from "./routes/telegram";
import { trips } from "./routes/trips";

// Mounted at app/api/[[...route]]/route.ts via hono/vercel. Business logic
// stays in src/domain/*; this file only wires routes.

/** The largest honest request is a patch of a whole trip, well under this. */
const MAX_BODY_BYTES = 512 * 1024;

const app = new Hono()
  .basePath("/api")
  .use(
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: (c) => c.json({ error: "too large" }, 413),
    }),
  )
  .get("/health", (c) =>
    c.json({ status: "ok", time: new Date().toISOString() }),
  )
  .route("/briefings", briefings)
  .route("/cron", cron)
  .route("/curation", curation)
  .route("/devices", devices)
  .route("/interventions", interventions)
  .route("/ops", ops)
  .route("/places", places)
  .route("/places", enrichment)
  .route("/route", route)
  .route("/saved", saved)
  .route("/telegram", telegram)
  .route("/trips", trips);

// A client reads every answer as JSON, failures included. What went wrong is for
// the logs: the message can name tables, hosts and other people's data.
app.onError((error, c) => {
  if (error instanceof HTTPException) return error.getResponse();
  console.error(`${c.req.method} ${c.req.path}`, error);
  return c.json({ error: "internal" }, 500);
});

export type AppType = typeof app;
export default app;
