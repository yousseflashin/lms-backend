-- CreateEnum
CREATE TYPE "public"."publishStatus" AS ENUM ('PUBLISHED', 'UNPUBLISHED');

-- CreateEnum
CREATE TYPE "public"."videoStatus" AS ENUM ('PENDING', 'READY', 'COMPLETED', 'FAILED');

-- AlterTable
ALTER TABLE "public"."Lecture" ADD COLUMN     "publishStatus" "public"."publishStatus" NOT NULL DEFAULT 'UNPUBLISHED',
ADD COLUMN     "readyStatus" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "public"."Subtab" ADD COLUMN     "videoProcessingStatus" "public"."videoStatus";

-- AlterTable
ALTER TABLE "public"."Tab" ADD COLUMN     "readyStatus" BOOLEAN NOT NULL DEFAULT false;
