"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Constraints } from "@/domain/trip/generate/constraints";
import { withGuestSession } from "@/lib/guest-session";
import { apiClient } from "@/lib/hono-client";
import { Button, ButtonLink } from "@/ui/button";
import { Icon } from "@/ui/icon";
import { forgetConversation } from "./new-trip";

// Building a trip: one generate call, which takes tens of seconds with the
// model. The steps are what the pipeline does, in order; they advance on a
// clock while the call runs and all complete when it answers, then the page
// moves on to the trip.

export type BuildStep = { title: string; note: string };

type State =
  | { kind: "running"; step: number }
  | { kind: "failed"; reasons: string[] };

/** A trip that could not be built, and each reason why. */
class BuildFailure extends Error {
  constructor(readonly reasons: string[]) {
    super(reasons.join(" "));
  }
}

/** The build was called off: not a failure, and not something to show as one. */
class Cancelled extends Error {}

const POLL_MS = 3000;
/** Checks in a row that may fail before the build is given up on: a minute. */
const MAX_LOST = 20;

/** Waits on a build another call is running, until it has a trip or has none. */
async function awaitBuild(requestId: string, alive: () => boolean) {
  let lost = 0;
  while (alive()) {
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    // A connection lost for a moment is asked over again: the build goes on.
    const res = await apiClient.api.trips.generate[":requestId"]
      .$get({ param: { requestId } })
      .catch(() => null);
    if (!res || res.status >= 500) {
      if (++lost >= MAX_LOST) break;
      continue;
    }
    lost = 0;
    const body = (await res.json().catch(() => null)) as {
      status?: string;
      tripId?: string;
    } | null;
    if (body?.status === "done" && body.tripId) return body.tripId;
    if (body?.status === "cancelled") throw new Cancelled();
    // Released: the call that held it failed.
    if (body?.status === "unknown") break;
  }
  throw new Error(FAILED);
}

const FAILED =
  "The trip couldn’t be built. Try again, or change what you asked for.";

async function generate(
  constraints: Constraints,
  requestId: string | undefined,
  alive: () => boolean,
) {
  const res = await withGuestSession(() =>
    apiClient.api.trips.generate.$post({
      json: { ...constraints, requestId },
    }),
  ).catch((error: unknown) => {
    // The connection dropped, not the build: a phone that slept, a proxy that
    // would not wait. Where it stands is asked for instead.
    if (requestId && error instanceof TypeError) return null;
    throw error;
  });
  if (!res) return awaitBuild(requestId as string, alive);
  const status = res.status as number;
  const body = (await res.json().catch(() => null)) as {
    id?: string;
    error?: string;
    message?: string;
    explanations?: string[];
  } | null;
  if (res.ok && body?.id) return body.id;
  // This request is already being built — by this page before a reload, or
  // by another tab. Wait for that one rather than start another.
  if (status === 202 && requestId) return awaitBuild(requestId, alive);
  if (body?.error === "cancelled") throw new Cancelled();
  throw new BuildFailure(
    body?.explanations?.length ? body.explanations : [body?.message ?? FAILED],
  );
}

/**
 * Calls the build off and goes back to the conversation. A build that has
 * already finished cannot be called off: the page is about to open the trip.
 */
export function CancelBuild({ requestId }: { requestId?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="ghost"
      disabled={busy}
      onClick={async () => {
        if (!requestId) return router.push("/new");
        setBusy(true);
        // Leaving is what was asked for, whether or not the server heard.
        const res = await apiClient.api.trips.generate[":requestId"].cancel
          .$post({ param: { requestId } })
          .catch(() => null);
        const body = (await res?.json().catch(() => null)) as {
          cancelled?: boolean;
        } | null;
        if (body?.cancelled === false) return;
        router.push("/new");
      }}
    >
      Cancel
    </Button>
  );
}

export function BuildRunner({
  constraints,
  steps,
  requestId,
}: {
  constraints: Constraints;
  steps: BuildStep[];
  /** Minted on /new when the build was asked for: the same id is the same build. */
  requestId?: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "running", step: 0 });
  // The page may be hidden and shown again without being unmounted, which runs
  // the effect again. With an id that asks for the same build; without one it
  // would be another trip. A build that failed waits for a change to be asked.
  const settled = useRef(false);

  useEffect(() => {
    if (settled.current) return;
    if (!requestId) settled.current = true;

    const clock = setInterval(
      () =>
        setState((s) =>
          s.kind === "running" && s.step < steps.length - 1
            ? { kind: "running", step: s.step + 1 }
            : s,
        ),
      9000,
    );
    // Only for the page being looked at: a traveller who has gone elsewhere is
    // not pulled back to a trip that finished without them.
    let alive = true;
    const listening = () => alive || !requestId;
    generate(constraints, requestId, listening)
      .then((id) => {
        clearInterval(clock);
        if (!listening()) return;
        setState({ kind: "running", step: steps.length });
        forgetConversation();
        router.replace(`/trips/${id}`);
      })
      .catch((error: Error) => {
        clearInterval(clock);
        if (!listening()) return;
        settled.current = true;
        if (error instanceof Cancelled) router.replace("/new");
        else
          setState({
            kind: "failed",
            reasons:
              error instanceof BuildFailure ? error.reasons : [error.message],
          });
      });
    return () => {
      alive = false;
      clearInterval(clock);
    };
  }, [constraints, requestId, steps.length, router]);

  const current = state.kind === "running" ? state.step : -1;
  const progress =
    state.kind === "running"
      ? Math.min(100, Math.round(((current + 0.5) / steps.length) * 100))
      : 0;

  return (
    <>
      <div className="mx-6 h-[3px] overflow-hidden rounded-sm bg-track">
        <div
          className="h-full rounded-sm bg-agent transition-[width] duration-700"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex flex-col px-6 pb-5 pt-4">
        {steps.map((step, i) => {
          const status =
            state.kind === "failed"
              ? "waiting"
              : i < current
                ? "done"
                : i === current
                  ? "running"
                  : "waiting";
          return (
            <div
              key={step.title}
              className={`flex items-center gap-3 py-2.5 ${i > 0 ? "border-t border-track" : ""} ${
                status === "waiting" ? "opacity-50" : ""
              }`}
            >
              {status === "done" ? (
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-ok-tint text-ok">
                  <Icon name="check" size={11} strokeWidth={2.6} />
                </span>
              ) : status === "running" ? (
                <span className="size-5 shrink-0 animate-breathe rounded-full border-2 border-agent border-t-transparent" />
              ) : (
                <span className="size-5 shrink-0 rounded-full border-[1.5px] border-control" />
              )}
              <div className="flex-1">
                <div
                  className={`text-small ${status === "running" ? "font-semibold" : "font-medium"}`}
                >
                  {step.title}
                </div>
                <div
                  className={`text-mini ${status === "running" ? "text-agent" : "text-ink-faint"}`}
                >
                  {step.note}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {state.kind === "failed" ? (
        <div
          role="alert"
          className="mx-6 mb-6 flex flex-col gap-3 rounded-control border border-alert/30 bg-alert/10 px-3.5 py-3"
        >
          <span className="text-small font-semibold text-alert">
            This trip can’t be built as asked
          </span>
          {state.reasons.map((reason) => (
            <span key={reason} className="text-small text-ink">
              {reason}
            </span>
          ))}
          <div>
            <ButtonLink href="/new" size="sm">
              Change what I asked for
            </ButtonLink>
          </div>
        </div>
      ) : null}
    </>
  );
}
