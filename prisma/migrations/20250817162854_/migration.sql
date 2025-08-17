/*
  Warnings:

  - You are about to drop the column `provider` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `providerRef` on the `Transaction` table. All the data in the column will be lost.
  - Added the required column `paymentMethod` to the `Transaction` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."Transaction" DROP COLUMN "provider",
DROP COLUMN "providerRef",
ADD COLUMN     "code" TEXT,
ADD COLUMN     "paymentMethod" TEXT NOT NULL;
