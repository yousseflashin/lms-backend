-- AlterTable
ALTER TABLE "public"."Chapter" ADD COLUMN     "coverPhoto" TEXT;

-- AlterTable
ALTER TABLE "public"."Option" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "imageUrl" TEXT,
ALTER COLUMN "text" DROP NOT NULL;
