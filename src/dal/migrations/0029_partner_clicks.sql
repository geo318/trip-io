CREATE TABLE "partner_click" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trip_id" uuid,
	"kind" text NOT NULL,
	"place" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "partner_click" ADD CONSTRAINT "partner_click_trip_id_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trip"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "partner_click_created_idx" ON "partner_click" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "partner_click_trip_id_idx" ON "partner_click" USING btree ("trip_id");