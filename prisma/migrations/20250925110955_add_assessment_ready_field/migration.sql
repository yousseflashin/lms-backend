-- AlterEnum
ALTER TYPE "public"."AssessmentType" ADD VALUE 'QUIZ';

-- AlterTable
ALTER TABLE "public"."Assessment" ADD COLUMN     "isReady" BOOLEAN NOT NULL DEFAULT false;
