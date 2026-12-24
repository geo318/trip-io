"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import type { Constraints } from "@/domain/trip/generate/constraints";
import {
  advice,
  assessAsked,
  reasons,
} from "@/domain/trip/generate/feasibility";
import { placeHighlights } from "@/domain/trip/generate/highlights";
import {
  applyEdit,
  INTAKE_MAX_CHARS,
  INTAKE_MAX_TURNS,
  type IntakeMessage,
  type IntakeOption,
  type IntakeState,
  initialState,
} from "@/domain/trip/generate/intake";
import { sketchTrip } from "@/domain/trip/generate/sketch";
import { withGuestSession } from "@/lib/guest-session";
import { apiClient } from "@/lib/hono-client";
import { Button } from "@/ui/button";
import { Card } from "@/ui/card";
import { Chip } from "@/ui/chip";
import { cx } from "@/ui/cx";
import { Icon } from "@/ui/icon";
import { Eyebrow } from "@/ui/text";
import { ConstraintCards } from "./constraint-cards";
import { HighlightCards } from "./highlight-cards";
import {
  canShuffle,
  dealt,
  picksKey,
  removed,
  showing,
  shuffled,
  withPicks,
} from "./highlight-model";
import {
  type Conversation,
  conversation as conversationSchema,
  encodeConstraints,
  forgetConversation,
  PLANNER_STORAGE_KEY,
  turnReply,
} from "./new-trip";
import { arrival } from "./planner-arrival";
import { OptionCards, TripSketchCard } from "./planner-cards";

// The conversation on /new. The traveller writes, the planner replies
// (src/bll/intake.ts), and along the way it puts cards down: the choices it
// offers, under the message that offers them, and the trip as it stands so
// far, in numbers. Sending a message never builds anything: the day-by-day
// plan is built by the one button on the sketch, and only by it — and not at
// all while the trip is red: a trip that cannot be done is explained, not
// attempted.

const OPENING =
  "Tell me about the trip you have in mind: where in Georgia, how long, who is coming and what you enjoy. I will work it out with you, and nothing is built until you say so.";

/** The tab's conversation, if it kept one this page can still read. */
function restore(): Conversation | null {
  try {
    const raw = sessionStorage.getItem(PLANNER_STORAGE_KEY);
    return raw
      ? (conversationSchema.safeParse(JSON.parse(raw)).data ?? null)
      : null;
  } catch {
    return null;
  }
}

/** Whether it was kept: without storage it does not survive leaving the page. */
function store(conversation: Conversation): boolean {
  try {
    sessionStorage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(conversation));
    return true;
  } catch {
    return false;
  }
}

const cardsReply = z.object({
  ok: z.literal(true),
  places: z.array(placeHighlights),
});

/** The cards for the trip as it stands (POST /api/trips/intake/highlights). */
async function readCards(constraints: Constraints) {
  const res = await withGuestSession(() =>
    apiClient.api.trips.intake.highlights.$post({ json: { constraints } }),
  );
  if ((res.status as number) === 429) {
    throw new Error(
      "That is a lot of asking in a short while. Give it a minute, or plan it as it is.",
    );
  }
  const body = cardsReply.safeParse(await res.json().catch(() => null));
  if (!res.ok || !body.success) {
    throw new Error(
      "I couldn’t find what to see just now. Plan it anyway, and every stop is still of what you enjoy.",
    );
  }
  return body.data.places;
}

async function takeTurn(state: IntakeState, messages: IntakeMessage[]) {
  const res = await withGuestSession(() =>
    apiClient.api.trips.intake.$post({ json: { state, messages } }),
  );
  if ((res.status as number) === 429) {
    throw new Error(
      "That is a lot of messages in a short while. Give it a minute, or build from the cards.",
    );
  }
  const body = turnReply.safeParse(await res.json().catch(() => null));
  if (!res.ok || !body.success) {
    throw new Error("I couldn’t reply just now. Try sending that again.");
  }
  return body.data;
}

/** A conversation nobody has started. */
const blank = (today: string): Conversation => ({
  messages: [],
  state: initialState(today),
  ready: false,
});

export function TripPlanner({
  today,
  initial,
  examples,
}: {
  /** YYYY-MM-DD in Tbilisi, from the server so both sides agree. */
  today: string;
  /** A first message carried here from the landing page. */
  initial?: string;
  examples: string[];
}) {
  const router = useRouter();
  const [conversation, setConversation] = useState<Conversation>(() =>
    blank(today),
  );
  const [text, setText] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cardsLoading, setCardsLoading] = useState(false);
  const [cardsError, setCardsError] = useState<string | null>(null);
  /** The cards to correct the request by hand, under the sketch. */
  const [details, setDetails] = useState(false);
  /** Nothing has happened on this page yet. */
  const first = useRef(true);
  /** The landing page's sentence this page sent, while the address has it. */
  const askedFor = useRef<string | null>(null);
  /** This page's conversation is one the tab keeps. */
  const kept = useRef(false);
  /** The latest message sent: a reply to an earlier one is not shown. */
  const turn = useRef(0);
  const end = useRef<HTMLDivElement>(null);
  /** Where the traveller is, once the browser says: the start until they name another. */
  const here = useRef<string | null>(null);
  const startHere = (s: IntakeState) =>
    here.current && !s.said.includes("start")
      ? applyEdit(s, { start: here.current })
      : s;

  const { messages, state, ready, unsupported, choosing } = conversation;
  /** The route and interests the cards are for: a change reads them again. */
  const cardsFor = picksKey(state.constraints);
  const picks =
    conversation.picks?.for === cardsFor ? conversation.picks : null;
  // Offered only under the message they answer: the planner's last word, with
  // nothing sent since. A question has answers to tap; a choice has cards.
  const latest = messages.at(-1)?.role === "planner";
  const answers = latest ? (conversation.suggestions ?? []) : [];
  const options = latest ? (conversation.options ?? []) : [];
  const turns = messages.filter((m) => m.role === "traveller").length;
  const talkedOut = turns >= INTAKE_MAX_TURNS;
  const answered = messages.some((m) => m.role === "planner");
  // A trip with no place of the traveller's own would be built on the default
  // route, which nobody asked for.
  const placed = state.said.includes("places");
  // A place the planner could not take is a reason the trip cannot be done as
  // asked, with the reason said when it is a known one.
  const verdict = useMemo(
    () => assessAsked(state.constraints, unsupported),
    [state.constraints, unsupported],
  );
  const sketch = useMemo(
    () => sketchTrip(state.constraints),
    [state.constraints],
  );

  const keep = (next: Conversation) => {
    kept.current = store(next);
  };
  const update = (next: Conversation) => {
    setConversation(next);
    keep(next);
  };
  /** From the conversation as it is by then: a reply may land after other changes. */
  const updateWith = (change: (prev: Conversation) => Conversation) =>
    setConversation((prev) => {
      const next = change(prev);
      keep(next);
      return next;
    });

  const send = async (raw: string, from: Conversation = conversation) => {
    if (!waiting) await ask(raw, from);
  };

  const ask = async (raw: string, from: Conversation) => {
    const said = raw.trim().slice(0, INTAKE_MAX_CHARS);
    if (!said) return;
    const mine = ++turn.current;
    const asked: IntakeMessage[] = [
      ...from.messages,
      { role: "traveller", text: said },
    ];
    setText("");
    setError(null);
    setWaiting(true);
    setConversation({ ...from, messages: asked });
    try {
      const answer = await takeTurn(from.state, asked);
      if (mine !== turn.current) return;
      update({
        messages: [...asked, { role: "planner", text: answer.reply }],
        // A turn asked before the position came back starts from Tbilisi.
        state: startHere(answer.state),
        ready: answer.ready,
        unsupported: answer.unsupported,
        suggestions: answer.suggestions,
        options: answer.options,
        // The cards stay down; a changed route or interests deals them again.
        choosing: from.choosing,
        picks: from.picks,
      });
    } catch (e) {
      if (mine !== turn.current) return;
      // Unsent: the words go back in the box rather than into a transcript
      // nobody answered.
      setConversation(from);
      setText(said);
      setError((e as Error).message);
    } finally {
      if (mine === turn.current) setWaiting(false);
    }
  };

  /** An empty page, and nothing still on its way to it. */
  const startOver = () => {
    turn.current++;
    kept.current = false;
    const fresh = { ...blank(today), state: startHere(initialState(today)) };
    setConversation(fresh);
    setText("");
    setWaiting(false);
    setError(null);
    setCardsLoading(false);
    setCardsError(null);
    setDetails(false);
    return fresh;
  };

  // Every arrival, not only the first: the page stays mounted between visits,
  // and an effect runs again each time it is shown (planner-arrival.ts). A
  // sentence from the landing page starts a new conversation and leaves the
  // address, so a reload restores it instead of sending it again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: on arrival, and when the address brings a sentence
  useEffect(() => {
    const prompt = initial?.trim() || undefined;
    const stored = restore();
    const what = arrival({
      prompt,
      asked: askedFor.current,
      first: first.current,
      kept: kept.current,
      stored: stored !== null,
    });
    first.current = false;
    askedFor.current = prompt ?? null;
    if (what === "ask" && prompt) {
      forgetConversation();
      router.replace("/new");
      void ask(prompt, startOver());
    } else if (what === "clear") {
      startOver();
    } else if (what === "restore" && stored) {
      kept.current = true;
      setConversation(stored);
    }
  }, [initial]);

  // Where the traveller is, asked once: a trip planned from a village in
  // Guria should not begin with a drive from Tbilisi. Refused, unavailable or
  // outside Georgia, the start stays Tbilisi until they say otherwise.
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, on mount
  useEffect(() => {
    if (!("geolocation" in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const res = await apiClient.api.places.where
          .$get({ query: { at: `${coords.longitude},${coords.latitude}` } })
          .catch(() => null);
        const body = res?.ok ? await res.json() : null;
        if (!body?.place) return;
        here.current = body.place.slug;
        setConversation((prev) => {
          const state = startHere(prev.state);
          if (state === prev.state) return prev;
          const next = { ...prev, state };
          keep(next);
          return next;
        });
      },
      () => {},
      { maximumAge: 10 * 60_000, timeout: 15_000 },
    );
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: follows the transcript
  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, waiting]);

  // Choosing the places by hand settles them: what was refused is no longer
  // being asked for.
  const edit = (patch: Partial<Constraints>) =>
    update({
      ...conversation,
      state: applyEdit(state, patch),
      unsupported: "places" in patch ? [] : unsupported,
    });

  // A card taken is the planner's change, made, and the traveller's answer,
  // said: the next turn starts from the request with it applied.
  const pick = (option: IntakeOption) =>
    void send(option.title, {
      ...conversation,
      state: applyEdit(state, option.patch),
      options: [],
    });

  // The cards, read when the traveller asks to choose, and again whenever the
  // route or what they enjoy changes while they are down. A card they kept
  // and is still in the new pool stays; one they turned down stays out.
  // biome-ignore lint/correctness/useExhaustiveDependencies: read per route and interests
  useEffect(() => {
    if (!choosing || !placed || !verdict.possible || picks) return;
    let live = true;
    setCardsLoading(true);
    setCardsError(null);
    readCards(state.constraints)
      .then((places) => {
        if (!live) return;
        updateWith((prev) => ({
          ...prev,
          picks: dealt(
            picksKey(prev.state.constraints),
            places,
            prev.state.constraints.mustSee,
            prev.picks,
          ),
        }));
      })
      .catch((e) => live && setCardsError((e as Error).message))
      .finally(() => live && setCardsLoading(false));
    return () => {
      live = false;
    };
  }, [choosing, cardsFor, placed, verdict.possible]);

  const choose = () => update({ ...conversation, choosing: true });

  const build = () =>
    verdict.possible &&
    placed &&
    router.push(
      `/new/building?c=${encodeConstraints(withPicks(state.constraints, picks))}&r=${crypto.randomUUID()}`,
    );

  // The suggestions are a list of their own, to the right of the conversation
  // on a wide screen and under its opening on a phone. One starts a
  // conversation; once there is one, it goes into the box to be sent or changed.
  const suggestions = (
    <>
      <Eyebrow>Try one of these</Eyebrow>
      <div className="flex flex-wrap gap-2 lg:flex-col lg:flex-nowrap lg:items-start">
        {examples.map((example) => (
          <button
            key={example}
            type="button"
            disabled={waiting || talkedOut}
            onClick={() =>
              messages.length === 0 ? void send(example) : setText(example)
            }
          >
            <Chip className="h-auto min-h-7 cursor-pointer rounded-2xl py-1 text-left hover:border-control">
              {example}
            </Chip>
          </button>
        ))}
      </div>
    </>
  );

  return (
    <div className="flex w-full flex-col gap-6 lg:flex-row lg:items-start">
      <div className="flex w-full min-w-0 max-w-[820px] flex-1 flex-col gap-4">
        <div role="log" aria-live="polite" className="flex flex-col gap-3">
          <PlannerSays>{OPENING}</PlannerSays>

          {messages.length === 0 && !waiting ? (
            <div className="flex flex-col gap-2 pl-[27px] lg:hidden">
              {suggestions}
            </div>
          ) : null}

          {messages.map((m, i) =>
            m.role === "traveller" ? (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: a transcript only grows
                key={i}
                className="max-w-[85%] self-end whitespace-pre-wrap rounded-card border border-hairline bg-surface-subtle px-3.5 py-2.5 text-small"
              >
                {m.text}
              </div>
            ) : (
              // biome-ignore lint/suspicious/noArrayIndexKey: a transcript only grows
              <PlannerSays key={i}>{m.text}</PlannerSays>
            ),
          )}

          {waiting ? <PlannerSays faint>Thinking…</PlannerSays> : null}

          {answers.length && !waiting && !talkedOut ? (
            <div className="flex flex-wrap gap-2 pl-[27px]">
              {answers.map((answer) => (
                <button
                  key={answer}
                  type="button"
                  onClick={() => void send(answer)}
                >
                  <Chip className="cursor-pointer hover:border-control">
                    {answer}
                  </Chip>
                </button>
              ))}
            </div>
          ) : null}

          {options.length && !waiting && !talkedOut ? (
            <div className="pl-[27px]">
              <OptionCards options={options} onPick={pick} />
            </div>
          ) : null}
        </div>

        {answered ? (
          <div className="flex flex-col gap-3 lg:pl-[27px]">
            <TripSketchCard
              // Put down again whenever the trip changes: the card is the
              // planner's latest word on it, not a form that edits in place.
              key={JSON.stringify(state.constraints)}
              constraints={state.constraints}
              sketch={sketch}
              said={(k) => (state.said as (keyof Constraints)[]).includes(k)}
              blockers={reasons(verdict)}
              advice={advice(verdict)}
              ready={ready}
              onInterests={(interests) => edit({ interests })}
            >
              {state.constraints.notes ? (
                <p className="text-mini text-ink-muted">
                  <span className="font-medium text-ink">Keeping in mind:</span>{" "}
                  {state.constraints.notes}{" "}
                  <button
                    type="button"
                    onClick={() =>
                      update({
                        ...conversation,
                        state: {
                          ...state,
                          constraints: { ...state.constraints, notes: "" },
                        },
                      })
                    }
                    className="font-medium text-agent"
                  >
                    Clear
                  </button>
                </p>
              ) : null}
              <div className="flex flex-wrap items-center gap-2.5">
                {choosing && placed && verdict.possible ? null : (
                  <Button
                    variant="primary"
                    size="lg"
                    className="px-5 font-semibold shadow-agent disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
                    disabled={waiting || !verdict.possible || !placed}
                    onClick={choose}
                  >
                    {ready
                      ? "Looks right — choose what to see"
                      : "Choose what to see"}
                    <Icon name="arrowRight" size={15} strokeWidth={1.8} />
                  </Button>
                )}
                <Button
                  size="lg"
                  className="px-4"
                  aria-expanded={details}
                  onClick={() => setDetails(!details)}
                >
                  {details ? "Hide the details" : "Correct the details"}
                  <Icon
                    name="chevronDown"
                    size={15}
                    className={cx(
                      "transition-transform",
                      details && "rotate-180",
                    )}
                  />
                </Button>
              </div>
              <span className="text-mini text-ink-muted">
                {!verdict.possible
                  ? "Put the red part right first, or tell me what to change."
                  : !placed
                    ? "Tell me where in Georgia first, or choose it in the details."
                    : choosing
                      ? "Change anything here and the cards below follow."
                      : ready
                        ? "Next, the places each stop is known for, to keep or shuffle."
                        : "Anything not yet said is assumed. Keep talking, or choose what to see now."}
              </span>
            </TripSketchCard>
            {choosing && placed && verdict.possible ? (
              <HighlightCards
                places={picks?.places ?? null}
                showing={(place) => (picks ? showing(picks, place) : [])}
                canShuffle={(place, id) =>
                  picks ? canShuffle(picks, place, id) : false
                }
                loading={cardsLoading}
                error={cardsError}
                onShuffle={(place, id) =>
                  picks &&
                  update({ ...conversation, picks: shuffled(picks, place, id) })
                }
                onRemove={(place, id) =>
                  picks &&
                  update({ ...conversation, picks: removed(picks, place, id) })
                }
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    variant="primary"
                    size="lg"
                    className="px-5 font-semibold shadow-agent disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
                    disabled={waiting || (cardsLoading && !picks)}
                    onClick={build}
                  >
                    Plan every day
                    <Icon name="arrowRight" size={15} strokeWidth={1.8} />
                  </Button>
                  <span className="text-mini text-ink-muted">
                    Builds every day around these, stop by stop, for you to
                    edit. Takes up to a minute.
                  </span>
                </div>
              </HighlightCards>
            ) : null}
            {details || !verdict.possible ? (
              <ConstraintCards
                constraints={state.constraints}
                said={(k) => (state.said as (keyof Constraints)[]).includes(k)}
                verdict={verdict}
                onChange={edit}
                today={today}
              />
            ) : null}
          </div>
        ) : null}

        <Card className="flex flex-col gap-2 rounded-[16px] p-3 shadow-lifted lg:p-4">
          <div className="flex items-end gap-3">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                talkedOut
                  ? "Correct a card above, or build the trip"
                  : answered
                    ? "Reply, or change anything"
                    : "7 days in Georgia, €700, nature and monasteries, with my father"
              }
              aria-label="Message the planner"
              rows={2}
              maxLength={INTAKE_MAX_CHARS}
              disabled={talkedOut}
              // biome-ignore lint/a11y/noAutofocus: the page is this box
              autoFocus
              onKeyDown={(e) => {
                // Enter sends, except mid-composition (an IME's Enter picks a
                // candidate) and on a touch keyboard, where Enter is the only
                // way to a new line and the button is the way to send.
                if (
                  e.key !== "Enter" ||
                  e.shiftKey ||
                  e.nativeEvent.isComposing ||
                  window.matchMedia("(pointer: coarse)").matches
                ) {
                  return;
                }
                e.preventDefault();
                void send(text);
              }}
              className="w-full flex-1 resize-none bg-transparent text-[15px] leading-[1.5] outline-none placeholder:text-ink-faint"
            />
            <button
              type="button"
              aria-label="Send"
              disabled={waiting || talkedOut || !text.trim()}
              onClick={() => void send(text)}
              className="flex size-[38px] shrink-0 items-center justify-center rounded-control bg-agent text-on-accent transition-colors hover:bg-agent-hover disabled:opacity-50"
            >
              <Icon
                name="arrowRight"
                size={15}
                strokeWidth={1.8}
                className="-rotate-90"
              />
            </button>
          </div>
          {error ? (
            <p className="text-mini text-alert">{error}</p>
          ) : (
            <p className="hidden text-mini text-ink-faint lg:block">
              {talkedOut
                ? "We have talked this one through. The cards are yours to correct."
                : "Enter to send · Shift+Enter for a new line"}
            </p>
          )}
        </Card>
        <div ref={end} />
      </div>
      <aside className="hidden w-[240px] shrink-0 flex-col gap-2 border-l border-hairline pl-5 lg:flex">
        {suggestions}
      </aside>
    </div>
  );
}

function PlannerSays({
  children,
  faint = false,
}: {
  children: React.ReactNode;
  faint?: boolean;
}) {
  return (
    <div className="flex max-w-[92%] items-start gap-3">
      <Icon name="sparkle" size={15} className="mt-[3px] shrink-0 text-agent" />
      <p
        className={cx(
          "whitespace-pre-wrap text-small",
          faint ? "text-ink-faint" : "text-ink",
        )}
      >
        {children}
      </p>
    </div>
  );
}
