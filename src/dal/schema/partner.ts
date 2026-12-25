import { index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { id, tstz } from "./columns.ts";
import { trip } from "./trip.ts";

// One row per press of a partner link (docs/partner-links.md): the only half of
// a commission we can see. The sale is on the partner's side, in its own
// reports. No traveller is named, and the count outlives the trip it was on.
export const partnerClick = pgTable(
  "partner_click",
  {
    id: id(),
    tripId: uuid("trip_id").references(() => trip.id, { onDelete: "set null" }),
    // One of `partnerKinds` (src/domain/billing/partners.ts), checked at write.
    kind: text("kind").notNull(),
    // The destination's slug, for a link that looks in one town.
    place: text("place"),
    createdAt: tstz("created_at"),
  },
  (t) => [
    index("partner_click_created_idx").on(t.createdAt),
    // Deleting a trip nulls this, and finds the rows by it.
    index("partner_click_trip_id_idx").on(t.tripId),
  ],
);
