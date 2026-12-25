import { type CreateEmailRequestOptions, Resend } from "resend";
import type { Delivery, Mailer, Message } from "../domain/watch/briefing.ts";

// Email delivery. One provider, one call, and a deliberate refusal to throw.
//
// The briefing is written and stored before this runs, so a Resend outage
// delays the traveller's email and does not cost them their morning: the in-app
// briefing is already there. What happens next is the job's to decide
// (src/bll/briefing.ts, `sendBriefingEmail`), and it depends on one thing only
// this file can know: whether trying again could help.

/**
 * Both are required to send, and neither is required to build. An unset key
 * means email is switched off, which is the correct state until Phase 4's
 * domain is verified — not a crash at import time.
 */
const FROM_ENV = "BRIEFING_FROM";
const KEY_ENV = "RESEND_API_KEY";

const TIMEOUT_MS = 10_000;

let client: Resend | undefined;

export const emailConfigured = (): boolean =>
  Boolean(process.env[KEY_ENV] && process.env[FROM_ENV]);

/**
 * Worth another try: no answer at all (the SDK reports a network failure or our
 * timeout with a null status), too many requests, the provider's own fault, or
 * an earlier attempt with this key still being processed. Anything else is about
 * the message, and the message will not have changed.
 */
const worthRetrying = (error: {
  name: string;
  statusCode?: number | null;
}): boolean =>
  error.statusCode == null ||
  error.statusCode === 429 ||
  error.statusCode >= 500 ||
  error.name === "concurrent_idempotent_requests";

export const sendWithResend: Mailer = async (
  message: Message,
): Promise<Delivery> => {
  const key = process.env[KEY_ENV];
  const from = process.env[FROM_ENV];
  if (!key || !from) {
    return {
      sent: false,
      error: `${KEY_ENV} or ${FROM_ENV} is not set`,
      retry: false,
    };
  }

  client ??= new Resend(key);

  // `signal` is not in the SDK's types, but its request options are spread into
  // `fetch` as they are, which is the only way to give it a time limit.
  const options: CreateEmailRequestOptions & { signal: AbortSignal } = {
    idempotencyKey: message.key,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  };

  try {
    const { data, error } = await client.emails.send(
      {
        from,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
        headers: {
          // Keeps Gmail from threading one morning's briefing under another's.
          // The key and not a random id: a retry has to be the same message, or
          // Resend refuses it for reusing the key.
          "X-Entity-Ref-ID": message.key,
          // A page, not a one-click endpoint, so no List-Unsubscribe-Post: that
          // header promises a POST to this address would unsubscribe.
          "List-Unsubscribe": `<${message.unsubscribe}>`,
        },
      },
      options,
    );

    if (error) {
      return {
        sent: false,
        error: `${error.name}: ${error.message}`,
        retry: worthRetrying(error),
      };
    }
    if (!data?.id) {
      return { sent: false, error: "resend returned no id", retry: true };
    }
    return { sent: true, id: data.id };
  } catch (error) {
    return { sent: false, error: (error as Error).message, retry: true };
  }
};
