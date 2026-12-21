-- Envelopes and zero-based are retired: people on them move to no plan. Their category
-- limits stay (they still drive the 80% / 100% alerts and are set on Categories). Postgres
-- can't drop enum values, so the type is rebuilt.
UPDATE "profile" SET "budget_method" = NULL WHERE "budget_method" IN ('envelope', 'zero_based');--> statement-breakpoint
ALTER TYPE "public"."budget_method" RENAME TO "budget_method_old";--> statement-breakpoint
CREATE TYPE "public"."budget_method" AS ENUM('fifty_thirty_twenty', 'pay_yourself_first');--> statement-breakpoint
ALTER TABLE "profile" ALTER COLUMN "budget_method" SET DATA TYPE "public"."budget_method" USING "budget_method"::text::"public"."budget_method";--> statement-breakpoint
DROP TYPE "public"."budget_method_old";
