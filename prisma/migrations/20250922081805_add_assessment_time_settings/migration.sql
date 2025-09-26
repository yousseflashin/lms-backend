/*
  Warnings:

  - A unique constraint covering the columns `[sessionId]` on the table `AssessmentResult` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "public"."TimeType" AS ENUM ('OPEN', 'INTERVAL', 'DURATION_ONLY');

-- CreateEnum
CREATE TYPE "public"."SessionStatus" AS ENUM ('IN_PROGRESS', 'SUBMITTED', 'EXPIRED', 'CANCELLED');

-- AlterTable
ALTER TABLE "public"."Answer" ADD COLUMN     "sessionId" TEXT;

-- AlterTable
ALTER TABLE "public"."Assessment" ADD COLUMN     "durationMinutes" INTEGER,
ADD COLUMN     "endTime" TIMESTAMP(3),
ADD COLUMN     "startTime" TIMESTAMP(3),
ADD COLUMN     "timeType" "public"."TimeType" NOT NULL DEFAULT 'OPEN';

-- AlterTable
ALTER TABLE "public"."AssessmentResult" ADD COLUMN     "sessionId" TEXT;

-- CreateTable
CREATE TABLE "public"."UserAssessmentSession" (
    "session_id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "assessmentId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submittedAt" TIMESTAMP(3),
    "timeUpAt" TIMESTAMP(3),
    "status" "public"."SessionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "totalDurationMinutes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserAssessmentSession_pkey" PRIMARY KEY ("session_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserAssessmentSession_userId_assessmentId_status_key" ON "public"."UserAssessmentSession"("userId", "assessmentId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AssessmentResult_sessionId_key" ON "public"."AssessmentResult"("sessionId");

-- AddForeignKey
ALTER TABLE "public"."Answer" ADD CONSTRAINT "Answer_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "public"."UserAssessmentSession"("session_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."AssessmentResult" ADD CONSTRAINT "AssessmentResult_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "public"."UserAssessmentSession"("session_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."UserAssessmentSession" ADD CONSTRAINT "UserAssessmentSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."UserAssessmentSession" ADD CONSTRAINT "UserAssessmentSession_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "public"."Assessment"("assessment_id") ON DELETE RESTRICT ON UPDATE CASCADE;
