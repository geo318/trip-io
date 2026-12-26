import { sql } from "drizzle-orm";
import type { PartnerKind } from "../domain/billing/partners.ts";
import { db } from "./client.ts";

// `partner_click`: which partner links were pressed.

export async function insertPartnerClick(click: {
  tripId: string;
  kind: PartnerKind;
  place: string | null;
}): Promise<void> {
  await db.execute(sql`
    INSERT INTO partner_click (trip_id, kind, place)
    VALUES (${click.tripId}, ${click.kind}, ${click.place})
  `);
}
