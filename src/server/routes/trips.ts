import { zValidator } from "@hono/zod-validator";
import { type Context, Hono } from "hono";
import { z } from "zod";
import { askAboutTrip } from "@/bll/ask.ts";
import { briefingPage } from "@/bll/briefing.ts";
import { highlightsFor } from "@/bll/highlights.ts";
import { findHome } from "@/bll/home.ts";
import { planningTurn } from "@/bll/intake.ts";
import { alertsPage } from "@/bll/interventions.ts";
import { askLimits, buildLimits, withinLimits } from "@/bll/limits.ts";
import { followPartner, recordClick } from "@/bll/partners.ts";
import { GOOGLE_CONTENT_TTL_S } from "@/bll/place-enrichment.ts";
import { type RatingDeps, ratedInArea, ratingDefaults } from "@/bll/ratings.ts";
import { searchSights, sightNamed, takeSight } from "@/bll/sight-search.ts";
import { stayQuotes } from "@/bll/stay-rates.ts";
import { suggestForStop } from "@/bll/suggestions.ts";
import { submitSurvey } from "@/bll/survey.ts";
import {
  type AppendFailure,
  type AppendSuccess,
  accessTrip,
  appendPatch,
  createTrip,
  docAt,
  duplicateTrip,
  history,
  previewPatch,
  previewRetime,
  restoreTo,
  tripView,
  undoLast,
} from "@/bll/trip-document.ts";
import {
  buildState,
  buildTripOnce,
  cancelBuild,
  generateTrip,
} from "@/bll/trip-generation.ts";
import {
  dayForecast,
  itineraryFile,
  myTrips,
  tripScreen,
} from "@/bll/trip-screen.ts";
import { tripadvisorRatings } from "@/bll/tripadvisor-listings.ts";
import { demoCheckout, offerFor, startFreeWatch } from "@/bll/watch-pass.ts";
import {
  watchSettings as readWatchSettings,
  updateWatchSettings,
} from "@/bll/watch-settings.ts";
import { partnerKinds } from "@/domain/billing/partners.ts";
import { destinations } from "@/domain/catalogue/destinations.ts";
import { ASK_MAX_CHARS } from "@/domain/trip/ask.ts";
import { dayKey, tripHeader } from "@/domain/trip/document.ts";
import { constraints } from "@/domain/trip/generate/constraints.ts";
import { assessAsked } from "@/domain/trip/generate/feasibility.ts";
import {
  INTAKE_MAX_TURNS,
  initialState,
  intakeMessage,
  intakeState,
} from "@/domain/trip/generate/intake.ts";
import { headerFits, patchOps } from "@/domain/trip/patch.ts";
import { CLOCK_TIME, channels, muteFamilies } from "@/domain/watch/settings.ts";
import {
  googleLocalities,
  googleRatings,
  googleSights,
} from "@/infra/google-places.ts";
import { mapboxDirections } from "@/infra/mapbox-directions.ts";
import { upstashRatings } from "@/infra/upstash.ts";
import { env } from "@/lib/env.ts";
import { requireSession, type SessionEnv } from "../auth.ts";
import { partnerLinks } from "../partners.ts";
import { stayRates } from "../stay-rates.ts";
import { routeLimits } from "./route.ts";

// The trip document over HTTP. The work is done in src/bll/*; these handlers do
// validation, status codes and nothing else.

const params = z.object({ id: z.uuid() });

/** Routes a trip's long drives, to find places to stop on the way. */
const roads = mapboxDirections({ token: env.MAPBOX_DIRECTIONS_TOKEN });

/**
 * What travellers rate the places a trip goes, from Google, kept in Redis for
 * as long as its other answers are (docs/google-places.md). Without Redis
 * every trip searches, under the same daily ceiling. Tripadvisor's lists rate
 * them too, where they have been read (docs/tripadvisor-lists.md).
 */
const ratings: RatingDeps = {
  ...ratingDefaults(),
  source: googleRatings({ key: env.GOOGLE_PLACES_API_KEY }),
  kept:
    env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN
      ? upstashRatings({
          url: env.UPSTASH_REDIS_REST_URL,
          token: env.UPSTASH_REDIS_REST_TOKEN,
          provider: "google",
        })
      : undefined,
  ttlSeconds: env.GOOGLE_PLACES_CONTENT_TTL_S ?? GOOGLE_CONTENT_TTL_S,
  tripadvisor: tripadvisorRatings(Boolean(env.APIFY_TOKEN)),
};

/** Sights by name for /new: the catalogue's, then Google's (docs/google-places.md). */
const sightFinder = googleSights({ key: env.GOOGLE_PLACES_API_KEY });

/** Villages by name, for a traveller's home (src/bll/home.ts). */
const localityFinder = googleLocalities({ key: env.GOOGLE_PLACES_API_KEY });

/** One search session on the page: what ties Google's typing to the pick it ends in. */
const sightSession = z.uuid();

/** A point as `lon,lat`, the way the catalogue's `near` takes one. */
const lonLat = z
  .string()
  .regex(/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/, "expected lon,lat")
  .transform((s) => s.split(",").map(Number) as [number, number]);

const clockTime = z.string().regex(CLOCK_TIME, "expected HH:MM");

/** What a traveller may change about how a trip's watch reaches them. */
const watchSettings = z
  .object({
    channels: z.array(z.enum(channels)).max(channels.length).optional(),
    // Null switches quiet hours off: an answer, not a missing value.
    quietHours: z
      .object({ start: clockTime, end: clockTime })
      .nullable()
      .optional(),
    // The detector families that exist; muting one stops it being matched.
    mutedSources: z
      .array(z.enum(muteFamilies))
      .max(muteFamilies.length)
      .optional(),
    verbosity: z.enum(["affecting", "nearby"]).optional(),
  })
  .refine((s) => Object.values(s).some((v) => v !== undefined), {
    message: "nothing to change",
  });

/** Why a trip is off limits, as the status code the client acts on. */
const denied = (c: Context, reason: "not-found" | "forbidden") =>
  reason === "not-found"
    ? c.json({ error: "not found" as const }, 404)
    : c.json({ error: "forbidden" as const }, 403);

/** Failures from the store, as the status codes the client acts on. */
const failure = (result: AppendFailure) => {
  switch (result.code) {
    case "not-found":
      return { body: { error: "not found" as const }, status: 404 } as const;
    case "stale":
      // The client patched against a head that has moved: refetch, don't merge.
      return {
        body: { error: "stale" as const, headPatchId: result.headPatchId },
        status: 409,
      } as const;
    case "invalid":
      return {
        body: { error: "invalid ops" as const, issues: result.issues },
        status: 422,
      } as const;
    case "patch":
      return {
        body: { error: "patch failed" as const, message: result.message },
        status: 422,
      } as const;
    case "violations":
      return {
        body: {
          error: "would break the day" as const,
          blocking: result.blocking,
          violations: result.violations,
        },
        status: 422,
      } as const;
  }
};

const applied = (result: AppendSuccess) => ({
  head: result.patchId,
  seq: result.seq,
  doc: result.doc,
  warnings: result.introduced,
  violations: result.violations,
});

export const trips = new Hono<SessionEnv>()
  .use(requireSession)

  // The traveller's own trips, soonest first: the home list, Explore's "add to
  // trip", and the phone app's trip list.
  .get("/", async (c) => c.json({ trips: await myTrips(c.get("userId")) }))

  .post(
    "/",
    zValidator(
      "json",
      z.object({
        trip: tripHeader.refine(headerFits, {
          message: "the trip's details are too long",
        }),
      }),
    ),
    async (c) =>
      c.json(
        { id: await createTrip(c.req.valid("json").trip, c.get("userId")) },
        201,
      ),
  )

  // Where a conversation starts, for a client that cannot run the domain's
  // code itself (the phone app imports this package's types only): the request
  // with every field a default, whether it can be done, and what the places in
  // it are called.
  .get("/intake", (c) => {
    const state = initialState(dayKey(new Date()));
    return c.json({
      state,
      assessment: assessAsked(state.constraints),
      destinations: destinations.map(({ slug, name }) => ({ slug, name })),
    });
  })

  // One turn of the conversation on /new (src/bll/intake.ts): the request as
  // it stands and the messages so far in, a reply, the request as it now
  // stands and whether it can be done out. Builds nothing.
  .post(
    "/intake",
    zValidator(
      "json",
      z.object({
        state: intakeState,
        messages: z
          .array(intakeMessage)
          .min(1)
          .max(INTAKE_MAX_TURNS * 2)
          .refine((m) => m[m.length - 1]?.role === "traveller", {
            message: "the last message must be the traveller's",
          })
          .refine(
            (m) =>
              m.filter((x) => x.role === "traveller").length <=
              INTAKE_MAX_TURNS,
            { message: "too many turns" },
          ),
      }),
    ),
    async (c) => {
      const { state, messages } = c.req.valid("json");
      const userId = c.get("userId");
      const turn = await planningTurn(userId, state, messages, {
        sightNamed: (name, route) =>
          sightNamed(sightFinder, userId, name, route),
        homeNamed: (name, route) => findHome(localityFinder, name, route),
      });
      return turn.ok
        ? c.json({
            ...turn,
            assessment: assessAsked(turn.state.constraints, turn.unsupported),
          })
        : c.json({ ok: false as const, reason: turn.reason }, 429);
    },
  )

  // A sight typed on /new (src/bll/sight-search.ts): the catalogue's matches,
  // and Google's when the catalogue has too few. Builds nothing.
  .get(
    "/intake/sights",
    zValidator(
      "query",
      z.object({ q: z.string().max(100), session: sightSession }),
    ),
    async (c) => {
      const { q, session } = c.req.valid("query");
      const found = await searchSights(
        sightFinder,
        c.get("userId"),
        q,
        session,
      );
      return found.ok
        ? c.json(found)
        : c.json({ ok: false as const, reason: found.reason }, 429);
    },
  )

  // One of Google's suggestions, picked: taken into the catalogue, and the
  // must-see the page pins.
  .post(
    "/intake/sights",
    zValidator(
      "json",
      z.object({
        externalId: z.string().min(1).max(300),
        session: sightSession,
      }),
    ),
    async (c) => {
      const { externalId, session } = c.req.valid("json");
      const picked = await takeSight(
        sightFinder,
        c.get("userId"),
        externalId,
        session,
      );
      if (picked.ok) return c.json(picked);
      const status =
        picked.reason === "rate-limited"
          ? 429
          : picked.reason === "unavailable"
            ? 503
            : 422;
      return c.json({ ok: false as const, reason: picked.reason }, status);
    },
  )

  // The cards on /new (src/bll/highlights.ts): for each place on the route,
  // the sights of what the traveller enjoys, best known first, to keep or
  // shuffle before the build. Builds nothing.
  .post(
    "/intake/highlights",
    zValidator("json", z.object({ constraints })),
    async (c) => {
      const found = await highlightsFor(
        c.get("userId"),
        c.req.valid("json").constraints,
        { rated: (d, categories) => ratedInArea(d, ratings, categories) },
      );
      return found.ok
        ? c.json(found)
        : c.json({ ok: false as const, reason: found.reason }, 429);
    },
  )

  // Constraints in, a validated trip out (src/bll/trip-generation.ts). With a
  // `requestId` the build happens once however often it is asked for: a
  // repeat gets the same trip, or 202 while the first call is still composing.
  .post(
    "/generate",
    zValidator(
      "json",
      z.object({ ...constraints.shape, requestId: z.uuid().optional() }),
    ),
    async (c) => {
      const { requestId, ...wanted } = c.req.valid("json");
      const userId = c.get("userId");

      // A repeat of a build already asked for costs nothing, so it is never
      // refused: it is how a page finds the trip it was waiting for.
      const known = requestId && (await buildState(requestId, userId));
      if (!known && !(await withinLimits(buildLimits(userId), new Date()))) {
        const message =
          "That is as many trips as I can build for now. Try again later.";
        return c.json(
          { error: "rate-limited" as const, message, explanations: [message] },
          429,
        );
      }

      let result: Awaited<ReturnType<typeof generateTrip>>;
      if (requestId) {
        const outcome = await buildTripOnce(requestId, wanted, userId, {
          generate: (w, u, options) =>
            generateTrip(w, u, {
              ...options,
              roads,
              routeLimits,
              ratings,
              stayRates,
            }),
        });
        if (outcome.kind === "existing") {
          return c.json({ id: outcome.tripId }, 200);
        }
        if (outcome.kind === "in-progress") {
          return c.json({ status: "in-progress" as const }, 202);
        }
        if (outcome.kind === "cancelled") {
          return c.json({ error: "cancelled" as const }, 409);
        }
        result = outcome.kind === "built" ? outcome.trip : outcome.failure;
      } else {
        result = await generateTrip(wanted, userId, {
          roads,
          routeLimits,
          ratings,
          stayRates,
        });
      }

      if (!result.ok) {
        if (result.reason === "cancelled") {
          return c.json({ error: "cancelled" as const }, 409);
        }
        if (result.reason === "rejected") {
          const { body, status } = failure(result.failure);
          return c.json(body, status);
        }
        // Either way the traveller is told why, in terms of what they asked for.
        return c.json(
          {
            error: result.reason,
            message: result.explanations.join(" "),
            explanations: result.explanations,
            attempts: result.reason === "impossible" ? [] : result.attempts,
          },
          422,
        );
      }

      return c.json(
        {
          id: result.tripId,
          source: result.source,
          head: result.head,
          doc: result.doc,
          warnings: result.warnings,
        },
        201,
      );
    },
  )

  // Where a build request stands, for a page that arrived while it was running.
  .get(
    "/generate/:requestId",
    zValidator("param", z.object({ requestId: z.uuid() })),
    async (c) => {
      const state = await buildState(
        c.req.valid("param").requestId,
        c.get("userId"),
      );
      return c.json(state ?? { status: "unknown" as const });
    },
  )

  .post(
    "/generate/:requestId/cancel",
    zValidator("param", z.object({ requestId: z.uuid() })),
    async (c) =>
      c.json({
        cancelled: await cancelBuild(
          c.req.valid("param").requestId,
          c.get("userId"),
        ),
      }),
  )

  .get("/:id", zValidator("param", params), async (c) => {
    const { id } = c.req.valid("param");
    const access = await accessTrip(id, c.get("userId"));
    if (!access.ok) return denied(c, access.reason);

    const view = await tripView(id);
    return view ? c.json(view) : c.json({ error: "not found" }, 404);
  })

  // Everything the trip's screens show, in one read: the document, its places
  // and where they are, what the watch has matched, the alerts and the patch
  // log. What the web's pages read on the server, for a client that cannot.
  .get("/:id/screen", zValidator("param", params), async (c) => {
    const { id } = c.req.valid("param");
    const access = await accessTrip(id, c.get("userId"));
    if (!access.ok) return denied(c, access.reason);

    const screen = await tripScreen(id);
    return screen ? c.json(screen) : c.json({ error: "not found" }, 404);
  })

  // This morning's briefing, or the last one written. Null on a trip that has
  // not had one yet: an answer, not a missing page.
  .get("/:id/briefing", zValidator("param", params), async (c) => {
    const { id } = c.req.valid("param");
    const access = await accessTrip(id, c.get("userId"));
    if (!access.ok) return denied(c, access.reason);
    return c.json({ page: await briefingPage(id) });
  })

  // The hourly forecast for one day of the trip at one point: the rain ribbon
  // over a day. Null when the day is over or too far ahead to forecast.
  .get(
    "/:id/forecast",
    zValidator("param", params),
    zValidator("query", z.object({ date: z.iso.date(), near: lonLat })),
    async (c) => {
      const { id } = c.req.valid("param");
      const access = await accessTrip(id, c.get("userId"));
      if (!access.ok) return denied(c, access.reason);

      const { date, near } = c.req.valid("query");
      // Rounded as the web's ribbon rounds it, so one town is one forecast.
      const round = (n: number) => Math.round(n * 10) / 10;
      return c.json({
        hours: await dayForecast([round(near[0]), round(near[1])], date),
      });
    },
  )

  // The one question after a trip: would you pay for it to be watched
  // (src/bll/survey.ts). Asked once, of the owner, once the trip is over.
  .post(
    "/:id/survey",
    zValidator("param", params),
    zValidator(
      "json",
      z.object({
        wouldPay: z.boolean(),
        note: z.string().max(500).optional(),
      }),
    ),
    async (c) => {
      const { id } = c.req.valid("param");
      const access = await accessTrip(id, c.get("userId"));
      if (!access.ok) return denied(c, access.reason);

      const result = await submitSurvey({ tripId: id, ...c.req.valid("json") });
      return result === "recorded"
        ? c.json({ ok: true as const }, 201)
        : result === "already-answered"
          ? c.json({ error: "already answered" }, 409)
          : c.json({ error: "not askable yet" }, 409);
    },
  )

  .post(
    "/:id/patches",
    zValidator("param", params),
    zValidator(
      "json",
      z.object({
        parentId: z.uuid().nullable(),
        intent: z.string().min(1).max(200),
        ops: patchOps,
        clientSeq: z.number().int().optional(),
      }),
    ),
    async (c) => {
      const { id } = c.req.valid("param");
      const body = c.req.valid("json");
      const access = await accessTrip(id, c.get("userId"));
      if (!access.ok) return denied(c, access.reason);

      const result = await appendPatch({
        tripId: id,
        parentId: body.parentId,
        intent: body.intent,
        ops: body.ops,
        author: "user",
        acceptedBy: c.get("userId"),
        clientSeq: body.clientSeq ?? null,
      });
      if (!result.ok) {
        const { body: error, status } = failure(result);
        return c.json(error, status);
      }
      return c.json(applied(result));
    },
  )

  // A dry run of the same check: the replan preview now, the intervention diff
  // in Phase 5. Changes nothing.
  .post(
    "/:id/validate",
    zValidator("param", params),
    zValidator("json", z.object({ ops: patchOps })),
    async (c) => {
      const { id } = c.req.valid("param");
      const access = await accessTrip(id, c.get("userId"));
      if (!access.ok) return denied(c, access.reason);

      const result = await previewPatch(id, c.req.valid("json").ops);
      if (!result) return c.json({ error: "not found" }, 404);
      if (result.ok) {
        return c.json({
          ok: true as const,
          violations: result.violations,
          introduced: result.introduced,
        });
      }
      // A PatchError is an Error, whose `message` is not enumerable: passed
      // through as-is it serialises without the one field that says what
      // went wrong.
      if (result.kind === "patch") {
        const { code, path, message } = result.error;
        return c.json({
          ok: false as const,
          kind: "patch" as const,
          error: { code, path, message },
        });
      }
      return c.json(result);
    },
  )

  // An edit to one stop's time or length, and what it would push: a dry run for
  // the day editor's preview. The ops it returns are applied through /patches.
  .post(
    "/:id/retime",
    zValidator("param", params),
    zValidator(
      "json",
      z
        .object({
          nodeId: z.uuid(),
          startsAt: z.iso.datetime({ offset: true }).optional(),
          durationMin: z.number().int().min(5).max(720).optional(),
        })
        .refine(
          (b) => b.startsAt !== undefined || b.durationMin !== undefined,
          {
            message: "a start or a length",
          },
        ),
    ),
    async (c) => {
      const { id } = c.req.valid("param");
      const access = await accessTrip(id, c.get("userId"));
      if (!access.ok) return denied(c, access.reason);

      const { nodeId, ...edit } = c.req.valid("json");
      const preview = await previewRetime(id, nodeId, edit);
      return preview.ok
        ? c.json(preview)
        : c.json({ error: preview.reason }, 404);
    },
  )

  // Ways to change one stop. Read-only: the traveller applies one through
  // /patches, as they would an edit of their own.
  .post(
    "/:id/suggest",
    zValidator("param", params),
    zValidator(
      "json",
      z.object({
        nodeId: z.uuid(),
        wish: z.string().trim().max(200).optional(),
      }),
    ),
    async (c) => {
      const { id } = c.req.valid("param");
      const access = await accessTrip(id, c.get("userId"));
      if (!access.ok) return denied(c, access.reason);

      const { nodeId, wish } = c.req.valid("json");
      const outcome = await suggestForStop(
        id,
        c.get("userId"),
        nodeId,
        wish || null,
      );
      if (outcome.ok) return c.json(outcome);
      return c.json(
        { ok: false as const, reason: outcome.reason },
        outcome.reason === "rate-limited" ? 429 : 404,
      );
    },
  )

  .get("/:id/watch", zValidator("param", params), async (c) => {
    const { id } = c.req.valid("param");
    const access = await accessTrip(id, c.get("userId"));
    if (!access.ok) return denied(c, access.reason);
    const watch = await readWatchSettings(id);
    return watch ? c.json({ watch }) : c.json({ error: "not watched" }, 404);
  })

  // Channels and quiet hours. Push switched off mid-trip is recorded as a mute
  // (src/bll/watch-settings.ts) — a kill criterion, not just a preference.
  .patch(
    "/:id/watch",
    zValidator("param", params),
    zValidator("json", watchSettings),
    async (c) => {
      const { id } = c.req.valid("param");
      const access = await accessTrip(id, c.get("userId"));
      if (!access.ok) return denied(c, access.reason);

      const body = c.req.valid("json");
      const saved = await updateWatchSettings(id, {
        channels: body.channels ? [...new Set(body.channels)] : undefined,
        quietHours: body.quietHours,
        mutedSources: body.mutedSources
          ? [...new Set(body.mutedSources)]
          : undefined,
        verbosity: body.verbosity,
      });
      // A trip with no stops has no watch yet: nothing to be reached about.
      return saved ? c.body(null, 204) : c.json({ error: "not watched" }, 409);
    },
  )

  // The paywall. Planning is free; watching is bought per trip, the first free.
  .get("/:id/pass", zValidator("param", params), async (c) => {
    const { id } = c.req.valid("param");
    const access = await accessTrip(id, c.get("userId"));
    if (!access.ok) return denied(c, access.reason);
    return c.json({ offer: await offerFor(id, c.get("userId")) });
  })

  .post("/:id/pass", zValidator("param", params), async (c) => {
    const { id } = c.req.valid("param");
    const access = await accessTrip(id, c.get("userId"));
    if (!access.ok) return denied(c, access.reason);
    const result = await startFreeWatch(id, c.get("userId"));
    return result.ok
      ? c.json(result, 201)
      : c.json(
          { error: result.reason },
          result.reason === "payment-required" ? 402 : 409,
        );
  })

  // Stand-in checkout until Flitt: records a paid pass, charges nobody.
  .post("/:id/pass/checkout", zValidator("param", params), async (c) => {
    const { id } = c.req.valid("param");
    const access = await accessTrip(id, c.get("userId"));
    if (!access.ok) return denied(c, access.reason);
    const result = await demoCheckout(id, c.get("userId"));
    return result.ok
      ? c.json(result, 201)
      : c.json({ error: result.reason }, 409);
  })

  // A partner link on the trip screen, pressed: counted, then sent on. The
  // address comes from this deployment's settings, never from the request.
  .get(
    "/:id/go/:kind",
    zValidator("param", params.extend({ kind: z.enum(partnerKinds) })),
    zValidator("query", z.object({ place: z.string().max(60).optional() })),
    async (c) => {
      const { id, kind } = c.req.valid("param");
      const access = await accessTrip(id, c.get("userId"));
      if (!access.ok) return denied(c, access.reason);
      const url = await followPartner(
        { tripId: id, kind, place: c.req.valid("query").place },
        { links: partnerLinks, record: recordClick },
      );
      if (!url) return c.json({ error: "not found" }, 404);
      c.header("cache-control", "no-store");
      return c.redirect(url, 302);
    },
  )

  // "Plan it again": the same stops on new dates, as a new trip.
  .post(
    "/:id/duplicate",
    zValidator("param", params),
    zValidator("json", z.object({ startDate: z.iso.date() })),
    async (c) => {
      const { id } = c.req.valid("param");
      const access = await accessTrip(id, c.get("userId"));
      if (!access.ok) return denied(c, access.reason);

      const result = await duplicateTrip(
        id,
        c.get("userId"),
        c.req.valid("json").startDate,
      );
      if (!result.ok) {
        const { body, status } = failure(result);
        return c.json(body, status);
      }
      return c.json({ id: result.tripId }, 201);
    },
  )

  // A question about the trip, answered from the trip. Read-only.
  .post(
    "/:id/ask",
    zValidator("param", params),
    zValidator(
      "json",
      z.object({ question: z.string().trim().min(2).max(ASK_MAX_CHARS) }),
    ),
    async (c) => {
      const { id } = c.req.valid("param");
      const access = await accessTrip(id, c.get("userId"));
      if (!access.ok) return denied(c, access.reason);

      if (!(await withinLimits(askLimits(c.get("userId")), new Date()))) {
        return c.json({ error: "rate-limited" as const }, 429);
      }
      const result = await askAboutTrip(id, c.req.valid("json").question, {
        quotes: (doc, places) =>
          stayQuotes(doc, places, c.get("userId"), stayRates),
      });
      if (result.ok) {
        return c.json({ answer: result.answer, grounded: result.grounded });
      }
      return result.reason === "not-found"
        ? c.json({ error: "not found" as const }, 404)
        : c.json({ error: "unavailable" as const }, 503);
    },
  )

  // What the trip's stays ask on its dates, and where to book each: only those
  // somebody sells. Apart from the screen, because hotels take seconds to answer.
  .get("/:id/stays", zValidator("param", params), async (c) => {
    const { id } = c.req.valid("param");
    const access = await accessTrip(id, c.get("userId"));
    if (!access.ok) return denied(c, access.reason);

    const screen = await tripScreen(id);
    if (!screen) return c.json({ error: "not found" as const }, 404);
    const quotes = await stayQuotes(
      screen.doc,
      new Map(Object.entries(screen.places)),
      c.get("userId"),
      stayRates,
    );
    return c.json({
      stays: quotes.map((q) => ({ ...q, name: screen.places[q.placeId].name })),
    });
  })

  // The itinerary for a calendar app. Downloaded, so it carries a file name.
  .get("/:id/itinerary.ics", zValidator("param", params), async (c) => {
    const { id } = c.req.valid("param");
    const access = await accessTrip(id, c.get("userId"));
    if (!access.ok) return denied(c, access.reason);

    const file = await itineraryFile(id);
    if (!file) return c.json({ error: "not found" }, 404);
    return c.body(file, 200, {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="trip-${id.slice(0, 8)}.ics"`,
    });
  })

  // Everything this trip was told and what came of it: the phone's alert list,
  // and the way from a trip to an intervention card.
  .get("/:id/alerts", zValidator("param", params), async (c) => {
    const { id } = c.req.valid("param");
    const access = await accessTrip(id, c.get("userId"));
    if (!access.ok) return denied(c, access.reason);
    return c.json(await alertsPage(id));
  })

  .get("/:id/patches", zValidator("param", params), async (c) => {
    const { id } = c.req.valid("param");
    const access = await accessTrip(id, c.get("userId"));
    if (!access.ok) return denied(c, access.reason);
    return c.json({
      head: access.trip.headPatchId,
      patches: await history(id),
    });
  })

  .get(
    "/:id/patches/:patchId",
    zValidator("param", params.extend({ patchId: z.uuid() })),
    async (c) => {
      const { id, patchId } = c.req.valid("param");
      const access = await accessTrip(id, c.get("userId"));
      if (!access.ok) return denied(c, access.reason);
      const doc = await docAt(id, patchId);
      return doc ? c.json({ doc }) : c.json({ error: "not found" }, 404);
    },
  )

  .post("/:id/undo", zValidator("param", params), async (c) => {
    const { id } = c.req.valid("param");
    const access = await accessTrip(id, c.get("userId"));
    if (!access.ok) return denied(c, access.reason);

    const result = await undoLast(id, c.get("userId"));
    if (!result.ok) {
      if (result.code === "nothing-to-undo") {
        return c.json({ error: "nothing to undo" }, 409);
      }
      const { body, status } = failure(result);
      return c.json(body, status);
    }
    return c.json(applied(result));
  })

  .post(
    "/:id/restore",
    zValidator("param", params),
    zValidator("json", z.object({ patchId: z.uuid() })),
    async (c) => {
      const { id } = c.req.valid("param");
      const access = await accessTrip(id, c.get("userId"));
      if (!access.ok) return denied(c, access.reason);

      const result = await restoreTo(
        id,
        c.req.valid("json").patchId,
        c.get("userId"),
      );
      if (!result.ok) {
        if (result.code === "no-such-patch") {
          return c.json({ error: "not found" }, 404);
        }
        if (result.code === "no-change") {
          // Already that version: nothing to append, nothing to report.
          return c.json({ head: result.headPatchId, changed: false });
        }
        const { body, status } = failure(result);
        return c.json(body, status);
      }
      return c.json(applied(result));
    },
  );
