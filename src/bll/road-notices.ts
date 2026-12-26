import { recordCheck } from "../dal/checks.ts";
import { loadItem, markItem, storeAndQueue } from "../dal/source-items.ts";
import {
  NOTICE_REPORTER_NAME,
  type NoticeStatus,
  noticeReporterId,
  noticeText,
  noticeUrl,
  proposalFor,
  type RoadNotice,
  vetRoadClaim,
} from "../domain/watch/road-notice.ts";
import { fetchNotices } from "../infra/georoad.ts";
import { readRoadNotice } from "../infra/openai-road.ts";
import { type NoticeResult, publishNotice } from "./road-report.ts";

// Road automation: the Roads Department's own notices are read by a model, and
// each one that lands on a corridor is published. Until 2026-12-26 an operator
// approved each first; the owner chose to publish without that, because nobody
// was there to approve and a closure nobody sees helps no one. What still
// refuses a notice is in the domain (`vetRoadClaim`): a model's reading that
// disagrees with the department's status goes no further.
// (context/phase-8-design.md has the numbers.)

export const ROAD_NOTICE_JOB = "road-notice";
export const NOTICE_SOURCE = "georoad";

export type SenseRoadsReport = {
  fetched: number;
  queued: number;
  failed: number;
  error?: string;
};

/**
 * Fetch the newest page and queue a read of each notice not seen before. The
 * department's site being down is reported, as a news outlet's is, rather than
 * thrown: it is an ordinary hour, and the next one asks again.
 */
export async function senseRoadNotices(
  deps: { fetch?: (pages: number) => Promise<RoadNotice[]> } = {},
): Promise<SenseRoadsReport> {
  let notices: RoadNotice[];
  try {
    notices = await (deps.fetch ?? fetchNotices)(1);
  } catch (error) {
    return {
      fetched: 0,
      queued: 0,
      failed: 1,
      error: (error as Error).message,
    };
  }
  const queued = await storeAndQueue(
    NOTICE_SOURCE,
    "ka",
    ROAD_NOTICE_JOB,
    notices.map((n) => ({
      url: noticeUrl(n),
      text: noticeText(n),
      publishedAt: n.publishedAt,
      // The department's status is not in the stored text; it travels with the
      // job.
      payload: {
        noticeId: n.id,
        status: n.status,
        publishedAt: n.publishedAt,
      },
    })),
  );
  await recordCheck(NOTICE_SOURCE, new Date().toISOString());
  return { fetched: notices.length, queued, failed: 0 };
}

export type ReadDeps = {
  read?: typeof readRoadNotice;
  publish?: (
    ...args: Parameters<typeof publishNotice>
  ) => Promise<NoticeResult>;
  now?: () => Date;
};

export type ReadResult =
  | { published: true; reportId: string; eventId: string | null }
  | { published: false; reason: string };

/** The job: read one notice, and if it lands on a corridor, publish it. */
export async function readNotice(
  payload: {
    itemId: string;
    noticeId: number;
    status: NoticeStatus;
    publishedAt: string;
  },
  deps: ReadDeps = {},
): Promise<ReadResult> {
  const item = await loadItem(payload.itemId);
  if (!item) return { published: false, reason: "missing" };
  if (item.status !== "new") {
    return { published: false, reason: "already-read" };
  }

  const raw = await (deps.read ?? readRoadNotice)({
    text: item.originalText,
    status: payload.status,
    publishedAt: payload.publishedAt,
  });
  const vetted = vetRoadClaim(raw, {
    text: item.originalText,
    status: payload.status,
  });

  const record = (
    status: "empty" | "rejected" | "published",
    reason: string | null,
  ) =>
    markItem(payload.itemId, {
      status,
      reason,
      // Georgian; the English of a notice is the event's own summary.
      english: item.originalText,
      extraction: [raw],
    });

  if (!vetted.ok) {
    await record("rejected", vetted.reason);
    return { published: false, reason: vetted.reason };
  }
  const proposal = proposalFor(vetted.claim, payload);
  if (!proposal) {
    await record("empty", "not-on-a-corridor");
    return { published: false, reason: "not-on-a-corridor" };
  }

  const result = await (deps.publish ?? publishNotice)(
    {
      ...proposal,
      reporterId: noticeReporterId({ id: payload.noticeId }),
      reporterName: NOTICE_REPORTER_NAME,
      url: item.url,
    },
    deps.now?.() ?? new Date(),
  );
  if (!result.ok) {
    await record("rejected", result.reason);
    return { published: false, reason: result.reason };
  }
  if (result.status === "expired") {
    await record("empty", "expired");
    return { published: false, reason: "expired" };
  }
  await record("published", null);
  return {
    published: true,
    reportId: result.reportId,
    eventId: result.eventId,
  };
}
