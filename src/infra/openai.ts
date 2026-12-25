import OpenAI from "openai";
import type {
  Response,
  ResponseFormatTextJSONSchemaConfig,
} from "openai/resources/responses/responses";
import { insertModelCall } from "../dal/model-calls.ts";
import type { ModelPurpose } from "../domain/watch/kill-criteria.ts";
import { currentModelRefs } from "./model-refs.ts";

// The OpenAI client, shared by the calls this product makes: the trip
// composer (src/infra/openai-composer.ts), the watch layer's judge
// (src/infra/openai-judge.ts), the briefing composer
// (src/infra/openai-briefing.ts), the answer to a traveller's question about
// their trip (src/infra/openai-ask.ts) and the choice among checked changes to
// one stop (src/infra/openai-suggest.ts).
//
// The model id lives here rather than in each of them because it is one
// decision, not three. When it lived in two places and the pinned model was
// retired, both paths broke at once and needed the same edit twice.
//
// Pinned to an exact model, never an alias that moves. The judge's quality is
// the product, and `npm run judge:eval` is the only instrument that measures
// it — a model changing underneath that measurement is precisely the drift the
// harness exists to catch. Moving it is a deliberate edit, with the eval re-run.

export const MODEL = "gpt-5.4-mini";

/**
 * How hard the model thinks before it answers. These are reasoning models,
 * which take no `temperature`: effort is the dial instead, and it is set per
 * call because the three calls want different things — the judge is deciding,
 * the two composers are mostly writing.
 */
export type Effort = "low" | "medium" | "high";

/** How long one attempt may take, and how many more are made after it fails. */
export type CallLimits = { timeout: number; maxRetries: number };

/**
 * The SDK retries 408, 409, 429 and 5xx itself with exponential backoff, and
 * honours the server's `retry-after`. These are for calls made inside a request
 * (trip generation, a question about a trip), which get their only second
 * chances here.
 */
const DEFAULT_LIMITS: CallLimits = { timeout: 90_000, maxRetries: 3 };

/**
 * For calls made from a job. The defaults add up to six minutes, longer than
 * the function the drain runs in, and a function killed mid-call takes its whole
 * batch with it. A job needs none of that patience: the queue tries again in a
 * few minutes, which is a better answer to an outage than waiting inside one.
 */
export const QUEUED_CALL: CallLimits = { timeout: 45_000, maxRetries: 1 };

let client: OpenAI | undefined;

export function openai(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set");
  client ??= new OpenAI({
    apiKey,
    ...DEFAULT_LIMITS,
  });
  return client;
}

export type Turn = { role: "user" | "assistant"; content: string };

export type JsonCall = {
  /**
   * Who is asking, so spend can be reported by what it bought. Required, so the
   * compiler finds every caller and none is left out of the report.
   */
  purpose: ModelPurpose;
  instructions: string;
  input: Turn[];
  /** From `zodTextFormat`: a strict JSON Schema the decoder is held to. */
  format: ResponseFormatTextJSONSchemaConfig;
  effort: Effort;
  /** Left out, the client's own. Jobs pass `QUEUED_CALL`. */
  limits?: CallLimits;
};

/** One call as it was made and answered, for whoever is watching. */
export type ObservedCall = {
  purpose: ModelPurpose;
  model: string;
  instructions: string;
  input: Turn[];
  /** The parsed answer, or null when there was none. */
  output: unknown;
  error: string | null;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
};

const observers = new Set<(call: ObservedCall) => void>();

/**
 * Be told of every call: what was asked and what came back. For evals and
 * debugging scripts, which need the conversation itself and not only the
 * `model_call` row. Returns the way to stop.
 */
export function observeModelCalls(
  observer: (call: ObservedCall) => void,
): () => void {
  observers.add(observer);
  return () => observers.delete(observer);
}

/**
 * One structured call, returned as parsed JSON and nothing more.
 *
 * Parsed, not validated: every caller hands the result to a guard in the domain
 * (`readVerdict`, `readDraft`, the plan schema), so a bad answer is recorded
 * with its reason rather than thrown away here. `responses.parse` would throw
 * on the same answer instead, which is why this uses `create`.
 *
 * `store: false` because the input is a traveller's itinerary, and the
 * Responses API otherwise keeps it on OpenAI's side for thirty days for no use
 * of ours.
 */
export async function generateJson(call: JsonCall): Promise<unknown> {
  const started = Date.now();
  let response: Response | undefined;
  try {
    response = await openai().responses.create(
      {
        model: MODEL,
        instructions: call.instructions,
        input: call.input,
        text: { format: call.format },
        reasoning: { effort: call.effort },
        store: false,
      },
      call.limits,
    );

    if (response.status === "incomplete") {
      throw new Error(
        `the model stopped early: ${response.incomplete_details?.reason ?? "unknown reason"}`,
      );
    }
    const text = response.output_text;
    if (!text) throw new Error("the model returned no content");
    const parsed = JSON.parse(text);
    await record(call, response, started, null);
    observe(call, response, started, parsed, null);
    return parsed;
  } catch (error) {
    await record(call, response, started, (error as Error).message);
    observe(call, response, started, null, (error as Error).message);
    throw error;
  }
}

function observe(
  call: JsonCall,
  response: Response | undefined,
  started: number,
  output: unknown,
  error: string | null,
) {
  if (!observers.size) return;
  const seen: ObservedCall = {
    purpose: call.purpose,
    model: MODEL,
    instructions: call.instructions,
    input: call.input,
    output,
    error,
    latencyMs: Date.now() - started,
    inputTokens: response?.usage?.input_tokens ?? 0,
    outputTokens: response?.usage?.output_tokens ?? 0,
  };
  for (const observer of observers) observer(seen);
}

/**
 * Writes the call down, and never lets that fail the call: a bookkeeping error
 * must not cost anyone a judgement. Awaited rather than left running — on a
 * serverless function a promise nobody waits for is one the platform may
 * freeze before it lands, and one insert is milliseconds beside a model call.
 * A failed call is recorded too, with whatever usage the response carried.
 */
async function record(
  call: JsonCall,
  response: Response | undefined,
  started: number,
  error: string | null,
): Promise<void> {
  const usage = response?.usage;
  const { tripId, matchId } = currentModelRefs();
  try {
    await insertModelCall({
      purpose: call.purpose,
      model: MODEL,
      tripId: tripId ?? null,
      matchId: matchId ?? null,
      inputTokens: usage?.input_tokens ?? 0,
      cachedInputTokens: usage?.input_tokens_details?.cached_tokens ?? 0,
      outputTokens: usage?.output_tokens ?? 0,
      reasoningTokens: usage?.output_tokens_details?.reasoning_tokens ?? 0,
      latencyMs: Date.now() - started,
      ok: error === null,
      error,
    });
  } catch (writeError) {
    console.error("model_call not recorded:", (writeError as Error).message);
  }
}
