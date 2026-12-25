CREATE TABLE "watch_check" (
	"source" text NOT NULL,
	"region" text DEFAULT '' NOT NULL,
	"succeeded_at" timestamp with time zone NOT NULL,
	CONSTRAINT "watch_check_source_region_pk" PRIMARY KEY("source","region")
);
