/*
  Warnings:

  - You are about to drop the column `bookId` on the `Attachment` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."Attachment" DROP CONSTRAINT "Attachment_bookId_fkey";

-- DropIndex
DROP INDEX "public"."Attachment_bookId_idx";

-- AlterTable
ALTER TABLE "public"."Attachment" DROP COLUMN "bookId";

-- AlterTable
ALTER TABLE "public"."Lecture" ADD COLUMN     "videoProcessState" TEXT DEFAULT 'pending';
