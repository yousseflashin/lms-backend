-- AlterTable
ALTER TABLE "public"."Chapter" ALTER COLUMN "order" DROP NOT NULL;

-- AlterTable
ALTER TABLE "public"."Order" ALTER COLUMN "deliveryAddress" DROP NOT NULL,
ALTER COLUMN "fullName" DROP NOT NULL;

-- AlterTable
ALTER TABLE "public"."Year" ALTER COLUMN "order" DROP NOT NULL;
