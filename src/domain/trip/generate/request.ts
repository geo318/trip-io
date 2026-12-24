import {
  MAX_PLACES,
  mentions,
  unreachable,
} from "../../catalogue/destinations.ts";
import type { Pace } from "../document.ts";
import {
  type BudgetRate,
  budgetOf,
  type Constraints,
  DEFAULT_DAY_ENDS,
  DEFAULT_ENDPOINT,
  dayEnds,
  type Interest,
} from "./constraints.ts";
import { addDays } from "./schedule.ts";

// "7 days in Georgia, €700, nature and monasteries, with my father" → the
// constraints generation runs on. Deterministic, and every rule here is a
// test. On /new the planner is a model (intake.ts); this is what takes its turn
// when the model cannot, and where a conversation's defaults come from. What
// the words did not say is filled with a default and reported as assumed, so
// the screen can say "assumed" rather than pretend.

export type Understood = {
  constraints: Constraints;
  /** Fields the words actually said, as opposed to defaults. */
  said: (keyof Constraints)[];
  /** Places the words asked for that no trip can include, and why. */
  refused: { name: string; why: string }[];
};

const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];
/** A month, from its name or an abbreviation of it ("oct", "sept") — not any word that shares three letters with one. */
const monthOf = (word: string) => {
  const w = word.toLowerCase();
  return w.length < 3 ? -1 : MONTHS.findIndex((m) => m.startsWith(w));
};

const WORD_NUMBERS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  fourteen: 14,
};
const num = (s: string) => WORD_NUMBERS[s.toLowerCase()] ?? Number(s);
const NUMBER =
  "(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fourteen)";

/** What a place is known for, when the sentence names no place at all. */
const PLACE_HINTS: [string, RegExp][] = [
  ["kazbegi", /\b(mountains?|caucasus)\b/i],
  ["kakheti", /\b(wine|wineries|qvevri)\b/i],
  ["batumi", /\b(beach(es)?|sea)\b/i],
];

const STARTS =
  /\b(from|start(s|ing)? (in|from|at)|begin(s|ning)? (in|at)|arriv(e|ing) in|land(ing)? in|fly(ing)? into)$/;
const FINISHES =
  /\b(end(s|ing)? (in|at)|finish(es|ing)? (in|at)|back to|return(ing)? to|fly(ing)? out of|leav(e|ing) from)$/;
const ROUND_TRIP = /\b(round[- ]trip|and back|there and back|loop)\b/i;

/** "tbilisi - sighnaghi", "Tbilisi → Sighnaghi": a journey, said the way "Tbilisi to Sighnaghi" is. */
const asJourney = (text: string) =>
  text
    .replace(/\s*(->|→|–|—)\s*/g, " to ")
    .replace(/\s-\s/g, " to ")
    .replace(/([a-z]+)-([a-z]+)/gi, (joined, a: string, b: string) =>
      mentions(joined).length === 1 ? joined : `${a} to ${b}`,
    );

export type Route = {
  /** Where the sentence says the trip starts and finishes; absent when it does not say. */
  start?: string;
  finish?: string;
  /** What it visits, in order. */
  places: string[];
};

/**
 * The route the words describe: where it starts, the places it visits, where it
 * finishes. A start or a finish is where the traveller arrives and leaves, not
 * a day of the trip, so "Tbilisi - Sighnaghi - Tbilisi" is a start and finish in
 * Tbilisi around one place, and "Tbilisi to Sighnaghi" starts in Tbilisi and
 * visits Sighnaghi. A plain list ("Batumi, Kutaisi and Borjomi") is all places,
 * in the order said. A name said twice running is said once.
 */
function readRoute(text: string): Route | null {
  const named = mentions(asJourney(text));
  if (named.length === 0) {
    const hinted = PLACE_HINTS.filter(([, re]) => re.test(text)).map(
      ([slug]) => slug,
    );
    return hinted.length ? { places: hinted } : null;
  }
  const slugs = (ms: (typeof named)[number][]) =>
    ms
      .map((m) => m.slug)
      .filter((slug, i, all) => slug !== all[i - 1])
      .slice(0, MAX_PLACES);
  const roundTrip = ROUND_TRIP.test(text);

  // "A ... B ... A": there and back, whatever is said in between.
  const first = named[0];
  const last = named.at(-1) as (typeof named)[number];
  if (named.length >= 3 && first.slug === last.slug) {
    const places = slugs(named.slice(1, -1));
    if (places.length) return { start: first.slug, finish: first.slug, places };
  }

  // "from A", "starting in A", or a journey "A to B" that begins at A.
  const start =
    named.find((m) => STARTS.test(m.before)) ??
    (named.length > 1 && /\bto$/.test(named[1].before) ? first : undefined);
  const markedFinish = named.findLast(
    (m) => m !== start && FINISHES.test(m.before),
  );
  // "from A to B": B is where it ends, and a place it visits.
  const arrival =
    !markedFinish && !roundTrip && start
      ? named.find((m) => m !== start && /\bto$/.test(m.before))
      : undefined;
  const finish = markedFinish ?? arrival;

  const places = slugs([
    ...named.filter((m) => m !== start && m !== markedFinish && m !== arrival),
    ...(arrival ? [arrival] : []),
  ]);
  // "round trip from A to B" is a trip to B; "start in A" alone is a trip in A.
  const route: Route = {
    places: places.length
      ? places
      : slugs(named.filter((m) => m === start || m === markedFinish)),
  };
  if (start) route.start = start.slug;
  if (roundTrip && start) route.finish = start.slug;
  else if (finish) route.finish = finish.slug;
  return route;
}

const INTEREST_WORDS: [Interest, RegExp][] = [
  [
    "nature",
    /\b(nature|hik(e|es|ing)|mountains?|lakes?|walk(s|ing)?|trek(king)?|outdoors?)\b/i,
  ],
  [
    "heritage",
    /\b(monaster(y|ies)|church(es)?|castles?|fortress(es)?|histor(y|ic)|heritage|old town)\b/i,
  ],
  ["culture", /\b(museums?|art|culture|theat(re|er)|music|galler(y|ies))\b/i],
  ["food", /\b(food|wine|eat(ing)?|restaurants?|cuisine|cooking|supra)\b/i],
];

/** Days, from "7 days", "5 nights", "a week", "long weekend", "two weeks". */
function readDays(text: string): number | null {
  const days = text.match(new RegExp(`\\b${NUMBER}[- ](days?|d)\\b`, "i"));
  if (days) return num(days[1]);
  const nights = text.match(new RegExp(`\\b${NUMBER}[- ]nights?\\b`, "i"));
  if (nights) return num(nights[1]) + 1;
  const weeks = text.match(new RegExp(`\\b${NUMBER}[- ]weeks?\\b`, "i"));
  if (weeks) return num(weeks[1]) * 7;
  if (/\bfortnight\b/i.test(text)) return 14;
  if (/\bweek\b/i.test(text)) return 7;
  if (/\blong weekend\b/i.test(text)) return 3;
  if (/\bweekend\b/i.test(text)) return 2;
  return null;
}

const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

export type WeekdaySpan = {
  /** YYYY-MM-DD: the first day's next occurrence, today included. */
  startDate: string;
  /** Both ends included: Friday to Monday is four days. */
  days: number;
  /** 0 (Sunday) to 6: the weekday the trip starts on. */
  firstWeekday: number;
};

/** 0 (Sunday) to 6, for a YYYY-MM-DD. */
export const weekdayOf = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).getUTCDay();

/**
 * "Friday morning to Monday morning", "leave Friday, back on Monday": the
 * first and the last weekday named, as the days they span, both included.
 * Counting is the code's, not the model's: asked for Friday to Monday, a model
 * counts the nights and leaves Monday out. One weekday, or the same one twice,
 * is no span.
 */
export function readWeekdaySpan(
  text: string,
  today: string,
): WeekdaySpan | null {
  const named = [
    ...text.matchAll(
      /\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/gi,
    ),
  ].map((m) => WEEKDAYS.indexOf(m[1].toLowerCase()));
  if (named.length < 2) return null;
  const first = named[0];
  const last = named[named.length - 1];
  if (first === last) return null;
  return {
    startDate: addDays(today, (first - weekdayOf(today) + 7) % 7),
    days: ((last - first + 7) % 7) + 1,
    firstWeekday: first,
  };
}

/** A start date: "2026-10-12", "12 October", "Oct 12", "in October", "next week". */
function readStart(text: string, today: string): string | null {
  const iso = text.match(/\b(20\d\d-\d\d-\d\d)\b/);
  // A date already gone, or one that is not a date, is no start date.
  if (iso) {
    return iso[1] >= today && !Number.isNaN(Date.parse(iso[1])) ? iso[1] : null;
  }

  const [year] = today.split("-").map(Number);
  const on = (month: number, day: number) => {
    let date = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    if (date < today) date = `${year + 1}${date.slice(4)}`;
    return date;
  };
  const dayMonth = text.match(
    /\b(\d{1,2})(st|nd|rd|th)?\s+(of\s+)?([a-z]{3,9})\b/i,
  );
  if (dayMonth && monthOf(dayMonth[4]) >= 0) {
    return on(monthOf(dayMonth[4]), Number(dayMonth[1]));
  }
  const monthDay = text.match(/\b([a-z]{3,9})\s+(\d{1,2})(st|nd|rd|th)?\b/i);
  if (monthDay && monthOf(monthDay[1]) >= 0) {
    return on(monthOf(monthDay[1]), Number(monthDay[2]));
  }
  const inMonth = text.match(/\b(in|during|this|next)\s+([a-z]{3,9})\b/i);
  if (inMonth && monthOf(inMonth[2]) >= 0) {
    const first = on(monthOf(inMonth[2]), 1);
    return first < today ? today : first;
  }
  if (/\btomorrow\b/i.test(text)) return addDays(today, 1);
  if (/\bnext week\b/i.test(text)) return addDays(today, 7);
  if (/\bnext month\b/i.test(text)) return addDays(today, 30);
  return null;
}

/** Euros for one of each, near enough to plan by (December 2026). */
const TO_EUR: [RegExp, number][] = [
  [/gel|lari|₾/i, 0.34],
  [/usd|dollars?|\$/i, 0.88],
  [/gbp|pounds?|£/i, 1.18],
];

/** "1,500" and "1.500" are fifteen hundred; "49.50" is not. */
const readAmount = (raw: string) =>
  Number(
    /^\d{1,3}([.,]\d{3})+$/.test(raw)
      ? raw.replace(/[.,]/g, "")
      : raw.replace(/,/g, "").replace(/\.$/, ""),
  );

const A_DAY = String.raw`(?:(?:a|per|\/)\s*(?:day|night)\b(?!\s*trip)|daily\b)`;
const A_HEAD = String.raw`(?:each\b|pp\b|(?:a|per|\/)\s*(?:person|head|adult|traveller)\b)`;
/** What follows the figure: "a day each", "per person", "/person/day". */
const PER = new RegExp(
  String.raw`^\s*(?:budget\s+)?(?:(${A_DAY})\s*,?\s*(${A_HEAD})?|(${A_HEAD})\s*,?\s*(${A_DAY})?)`,
  "i",
);

/** A budget in euros, and what it is for when that is not the whole trip. */
function readBudget(
  text: string,
): { eur: number; per: BudgetRate["per"] | null } | null {
  const before = text.match(/([€$£₾])\s?(\d[\d,.]*)\s*(k\b)?/i);
  const after = text.match(
    /\b(\d[\d,.]*)\s*(k)?\s*(€|£|\$|₾|(?:eur|euros?|usd|dollars?|gbp|pounds?|gel|lari)\b)/i,
  );
  const m = before ?? after;
  if (!m) return null;
  const [n, k, unit] = before ? [m[2], m[3], m[1]] : [m[1], m[2], m[3]];
  const rate = TO_EUR.find(([re]) => re.test(unit))?.[1] ?? 1;
  const eur = Math.round(readAmount(n) * (k ? 1000 : 1) * rate);
  if (!Number.isFinite(eur)) return null;

  const said = text.slice((m.index ?? 0) + m[0].length).match(PER);
  const day = said?.[1] ?? said?.[4];
  const head = said?.[2] ?? said?.[3];
  return {
    eur,
    per: day && head ? "person-day" : day ? "day" : head ? "person" : null,
  };
}

function readParty(text: string): Constraints["party"] | null {
  const kids = text.match(
    new RegExp(`\\b${NUMBER}\\s+(kids|children)\\b`, "i"),
  );
  const children = kids
    ? num(kids[1])
    : /\b(kids|children|son|daughter|family)\b/i.test(text)
      ? 1
      : 0;
  const people = text.match(
    new RegExp(`\\b${NUMBER}\\s+(people|adults|of us|friends|persons)\\b`, "i"),
  );
  if (people) {
    const n = num(people[1]);
    return { adults: /friends/i.test(people[2]) ? n + 1 : n, children };
  }
  if (/\b(my )?parents\b/i.test(text)) return { adults: 3, children };
  if (
    /\bwith (my )?(father|dad|mother|mum|mom|partner|wife|husband|girlfriend|boyfriend|friend|brother|sister)\b/i.test(
      text,
    ) ||
    /\b(couple|honeymoon|the two of us)\b/i.test(text)
  ) {
    return { adults: 2, children };
  }
  if (children) return { adults: 2, children };
  if (/\b(solo|alone|by myself|on my own)\b/i.test(text)) {
    return { adults: 1, children: 0 };
  }
  return null;
}

function readPace(text: string): Pace | null {
  if (/\b(packed|busy|intense|as much as possible|lots to see)\b/i.test(text)) {
    return "packed";
  }
  if (/\b(relaxed|slow|easy|laid[- ]back|no rush|chill)\b/i.test(text)) {
    return "relaxed";
  }
  if (/\bmoderate\b/i.test(text)) return "moderate";
  return null;
}

/**
 * When the days end, from "back by 6pm", "until 22:00", "home by seven" or
 * "end the day at 9". A bare hour under 12 is the evening: nobody asks for a
 * day that ends at seven in the morning. Rounded to the half hour, and null
 * when it falls outside what a day may be.
 */
function readDayEnds(text: string): string | null {
  const m = text.match(
    new RegExp(
      `\\b(?:back|home|done|finish(?:ed)?|end(?:s|ing)?(?: the days?)?|wrap(?:ped)? up|until|till)\\s+(?:by|at|around|before)?\\s*${NUMBER}(?:[:.](\\d{2}))?\\s*(am|pm)?\\b(?!\\s*(?:days?|nights?|weeks?|people|adults|kids))`,
      "i",
    ),
  );
  if (!m) return null;
  let hour = num(m[1]);
  const minutes = m[2] ? Number(m[2]) : 0;
  if (!Number.isInteger(hour) || hour < 1 || hour > 23 || minutes > 59) {
    return null;
  }
  const meridiem = m[3]?.toLowerCase();
  if (meridiem === "pm" ? hour < 12 : !meridiem && hour < 12) hour += 12;
  const half = minutes < 15 ? "00" : minutes < 45 ? "30" : "00";
  if (minutes >= 45) hour += 1;
  const at = `${String(hour).padStart(2, "0")}:${half}`;
  return dayEnds.safeParse(at).success ? at : null;
}

function readMobility(text: string): Constraints["mobility"] | null {
  if (
    /\b(wheelchair|limited mobility|elderly|father|dad|mother|mum|mom|parents|grand(ma|pa|parents)|toddler)\b/i.test(
      text,
    )
  ) {
    return "low";
  }
  if (/\b(hard hikes?|trek(king)?|strenuous|fit|climb(ing)?)\b/i.test(text)) {
    return "high";
  }
  return null;
}

/** Read a sentence into constraints, with defaults for what it did not say. */
export function understand(text: string, today: string): Understood {
  const said: (keyof Constraints)[] = [];
  const pick = <K extends keyof Constraints>(
    key: K,
    value: Constraints[K] | null,
    fallback: Constraints[K],
  ): Constraints[K] => {
    if (value === null) return fallback;
    said.push(key);
    return value;
  };

  // The weekdays named say the length better than "weekend" does: Friday to
  // Monday is four days whatever it is called.
  const span = readWeekdaySpan(text, today);
  const days = pick("days", span?.days ?? readDays(text), 5);
  const clampedDays = Math.min(21, Math.max(1, days));
  const route = readRoute(text);
  const places = pick(
    "places",
    route?.places ?? null,
    clampedDays >= 4 ? ["tbilisi", "kazbegi"] : ["tbilisi"],
  );
  const start = pick("start", route?.start ?? null, DEFAULT_ENDPOINT);
  // Said where it starts and not where it finishes: it finishes where it started.
  const finish = pick("finish", route?.finish ?? null, start);
  const interestsSaid = INTEREST_WORDS.filter(([, re]) => re.test(text)).map(
    ([interest]) => interest,
  );
  const party = pick("party", readParty(text), { adults: 1, children: 0 });
  const mobility = pick("mobility", readMobility(text), "moderate");
  const pace = pick(
    "pace",
    readPace(text),
    mobility === "low" ? "relaxed" : "moderate",
  );
  const people = party.adults + party.children;
  const money = readBudget(text);
  const rate = money?.per
    ? { eur: Math.min(100_000, money.eur), per: money.per }
    : null;

  const constraints: Constraints = {
    startDate: pick(
      "startDate",
      readStart(text, today) ?? span?.startDate ?? null,
      addDays(today, 14),
    ),
    days: clampedDays,
    places,
    start,
    finish,
    pace,
    dayEnds: pick("dayEnds", readDayEnds(text), DEFAULT_DAY_ENDS),
    interests: pick(
      "interests",
      interestsSaid.length ? interestsSaid : null,
      [],
    ),
    party,
    mobility,
    budgetEur: Math.min(
      100_000,
      pick(
        "budgetEur",
        rate ? budgetOf(rate, clampedDays, people) : (money?.eur ?? null),
        90 * clampedDays * people,
      ),
    ),
    ...(rate ? { budgetRate: rate } : {}),
    ownCar: false,
    freeNights: 0,
    home: null,
    mustSee: [],
    avoid: [],
    notes: "",
  };
  return { constraints, said, refused: unreachable(text) };
}
