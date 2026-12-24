-- Places a curator has already rejected stayed `verified`, so plans could still
-- use them. From here a reject lowers the tier itself (src/dal/places.ts).
UPDATE "place" SET "tier" = 'raw'
WHERE "tier" = 'verified' AND (
  SELECT r."decision" FROM "place_review" r
  WHERE r."place_id" = "place"."id"
  ORDER BY r."created_at" DESC LIMIT 1
) = 'reject';
