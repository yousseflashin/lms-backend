-- AlterTable
ALTER TABLE "public"."Order" ADD COLUMN     "learningCenter" TEXT;

-- AlterTable
ALTER TABLE "public"."User" ALTER COLUMN "parentPhone" DROP NOT NULL;
