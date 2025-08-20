/*
  Warnings:

  - A unique constraint covering the columns `[studentPhone]` on the table `User` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "User_studentPhone_key" ON "public"."User"("studentPhone");
