-- AlterTable
ALTER TABLE "public"."User" ADD COLUMN     "gender" TEXT NOT NULL DEFAULT 'UNKNOWN',
ADD COLUMN     "gradeLevel" TEXT NOT NULL DEFAULT 'null';
