-- DropForeignKey
ALTER TABLE "public"."Lecture" DROP CONSTRAINT "Lecture_chapterId_fkey";

-- AddForeignKey
ALTER TABLE "public"."Lecture" ADD CONSTRAINT "Lecture_chapterId_fkey" FOREIGN KEY ("chapterId") REFERENCES "public"."Chapter"("chapter_id") ON DELETE CASCADE ON UPDATE CASCADE;
