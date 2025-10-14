-- DropForeignKey
ALTER TABLE "public"."Enrollment" DROP CONSTRAINT "Enrollment_lectureId_fkey";

-- AddForeignKey
ALTER TABLE "public"."Enrollment" ADD CONSTRAINT "Enrollment_lectureId_fkey" FOREIGN KEY ("lectureId") REFERENCES "public"."Lecture"("lecture_id") ON DELETE CASCADE ON UPDATE CASCADE;
