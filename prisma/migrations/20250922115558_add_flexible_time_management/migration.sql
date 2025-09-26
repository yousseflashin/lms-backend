/*
  Warnings:

  - The values [INTERVAL] on the enum `TimeType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "public"."TimeType_new" AS ENUM ('OPEN', 'INTERVAL_ONLY', 'DURATION_ONLY', 'INTERVAL_AND_DURATION');
ALTER TABLE "public"."Assessment" ALTER COLUMN "timeType" DROP DEFAULT;
ALTER TABLE "public"."Assessment" ALTER COLUMN "timeType" TYPE "public"."TimeType_new" USING ("timeType"::text::"public"."TimeType_new");
ALTER TYPE "public"."TimeType" RENAME TO "TimeType_old";
ALTER TYPE "public"."TimeType_new" RENAME TO "TimeType";
DROP TYPE "public"."TimeType_old";
ALTER TABLE "public"."Assessment" ALTER COLUMN "timeType" SET DEFAULT 'OPEN';
COMMIT;
