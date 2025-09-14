/*
  Warnings:

  - The `gradeLevel` column on the `User` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "public"."User" DROP COLUMN "gradeLevel",
ADD COLUMN     "gradeLevel" INTEGER NOT NULL DEFAULT 1;
