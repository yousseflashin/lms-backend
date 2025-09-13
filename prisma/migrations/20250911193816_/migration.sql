/*
  Warnings:

  - The values [EXAM,OTHER] on the enum `AttachmentType` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `lectureId` on the `Subtab` table. All the data in the column will be lost.
  - You are about to drop the column `order` on the `Year` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[reciteId]` on the table `Order` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `reciteId` to the `Order` table without a default value. This is not possible if the table is not empty.
  - Added the required column `Tab_id` to the `Subtab` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "public"."TabType" AS ENUM ('NORMAL', 'EXAM', 'QUIZ');

-- CreateEnum
CREATE TYPE "public"."SubtabRole" AS ENUM ('CONTENT', 'ANSWERS', 'SOLUTION_VIDEO');

-- AlterEnum
BEGIN;
CREATE TYPE "public"."AttachmentType_new" AS ENUM ('SLIDE', 'PDF', 'ASSIGNMENT');
ALTER TABLE "public"."Attachment" ALTER COLUMN "type" TYPE "public"."AttachmentType_new" USING ("type"::text::"public"."AttachmentType_new");
ALTER TYPE "public"."AttachmentType" RENAME TO "AttachmentType_old";
ALTER TYPE "public"."AttachmentType_new" RENAME TO "AttachmentType";
DROP TYPE "public"."AttachmentType_old";
COMMIT;

-- AlterEnum
ALTER TYPE "public"."EnrollmentStatus" ADD VALUE 'REJECTED';

-- DropForeignKey
ALTER TABLE "public"."Subtab" DROP CONSTRAINT "Subtab_lectureId_fkey";

-- AlterTable
ALTER TABLE "public"."Assessment" ADD COLUMN     "isImmediateFeedback" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "public"."Order" ADD COLUMN     "reciteId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."Subtab" DROP COLUMN "lectureId",
ADD COLUMN     "Tab_id" TEXT NOT NULL,
ADD COLUMN     "role" "public"."SubtabRole" NOT NULL DEFAULT 'CONTENT';

-- AlterTable
ALTER TABLE "public"."Tab" ADD COLUMN     "type" "public"."TabType" NOT NULL DEFAULT 'NORMAL';

-- AlterTable
ALTER TABLE "public"."User" ADD COLUMN     "Year_id" TEXT;

-- AlterTable
ALTER TABLE "public"."Year" DROP COLUMN "order",
ADD COLUMN     "grade" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "Order_reciteId_key" ON "public"."Order"("reciteId");

-- AddForeignKey
ALTER TABLE "public"."User" ADD CONSTRAINT "User_Year_id_fkey" FOREIGN KEY ("Year_id") REFERENCES "public"."Year"("year_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Subtab" ADD CONSTRAINT "Subtab_Tab_id_fkey" FOREIGN KEY ("Tab_id") REFERENCES "public"."Tab"("tab_id") ON DELETE RESTRICT ON UPDATE CASCADE;
