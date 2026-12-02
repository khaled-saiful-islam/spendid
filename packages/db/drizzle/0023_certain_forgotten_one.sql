CREATE TABLE "transfer_list" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" text NOT NULL,
	"starts_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "transfer_list" ADD CONSTRAINT "transfer_list_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "transfer_list_user_starts_idx" ON "transfer_list" USING btree ("user_id","starts_on");--> statement-breakpoint
-- Added empty first, filled in below, then required: existing rows have no list yet.
ALTER TABLE "monthly_transfer" ADD COLUMN "list_id" uuid;--> statement-breakpoint
-- Each person's existing transfers become one list, starting on the day (their own time zone)
-- they last saved it. It covers today's period, so safe to spend stays the same.
INSERT INTO "transfer_list" ("user_id", "starts_on")
SELECT mt."user_id",
	min((mt."created_at" AT TIME ZONE coalesce(
		(SELECT tz."name" FROM pg_timezone_names tz WHERE tz."name" = p."time_zone"),
		'UTC'
	))::date)
FROM "monthly_transfer" mt
LEFT JOIN "profile" p ON p."user_id" = mt."user_id"
GROUP BY mt."user_id";--> statement-breakpoint
UPDATE "monthly_transfer" mt SET "list_id" = tl."id"
FROM "transfer_list" tl
WHERE tl."user_id" = mt."user_id";--> statement-breakpoint
ALTER TABLE "monthly_transfer" ALTER COLUMN "list_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "monthly_transfer" ADD CONSTRAINT "monthly_transfer_list_id_transfer_list_id_fk" FOREIGN KEY ("list_id") REFERENCES "public"."transfer_list"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "monthly_transfer_list_idx" ON "monthly_transfer" USING btree ("list_id");
