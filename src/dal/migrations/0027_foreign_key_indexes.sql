DROP INDEX "job_claimable_idx";--> statement-breakpoint
CREATE INDEX "trip_generation_trip_id_idx" ON "trip_generation" USING btree ("trip_id");--> statement-breakpoint
CREATE INDEX "model_call_trip_id_idx" ON "model_call" USING btree ("trip_id");--> statement-breakpoint
CREATE INDEX "model_call_match_id_idx" ON "model_call" USING btree ("match_id");--> statement-breakpoint
CREATE INDEX "trip_patch_accepted_by_idx" ON "trip_patch" USING btree ("accepted_by");--> statement-breakpoint
CREATE INDEX "trip_patch_parent_id_idx" ON "trip_patch" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "event_match_node_id_idx" ON "event_match" USING btree ("node_id");--> statement-breakpoint
CREATE INDEX "intervention_patch_id_idx" ON "intervention" USING btree ("patch_id");--> statement-breakpoint
CREATE INDEX "job_claimable_idx" ON "job" USING btree ("run_after") WHERE "job"."completed_at" is null;