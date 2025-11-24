-- DropForeignKey
ALTER TABLE "public"."Answer" DROP CONSTRAINT "Answer_optionId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Answer" DROP CONSTRAINT "Answer_questionId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Assessment" DROP CONSTRAINT "Assessment_subtabId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Assessment" DROP CONSTRAINT "Assessment_tabId_fkey";

-- DropForeignKey
ALTER TABLE "public"."AssessmentResult" DROP CONSTRAINT "AssessmentResult_assessmentId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Attachment" DROP CONSTRAINT "Attachment_subtabId_fkey";

-- DropForeignKey
ALTER TABLE "public"."ChatRoom" DROP CONSTRAINT "ChatRoom_lectureId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Message" DROP CONSTRAINT "Message_chatRoomId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Option" DROP CONSTRAINT "Option_questionId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Question" DROP CONSTRAINT "Question_assessmentId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Subtab" DROP CONSTRAINT "Subtab_Tab_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."Tab" DROP CONSTRAINT "Tab_lectureId_fkey";

-- DropForeignKey
ALTER TABLE "public"."UserAssessmentSession" DROP CONSTRAINT "UserAssessmentSession_assessmentId_fkey";

-- AddForeignKey
ALTER TABLE "public"."Tab" ADD CONSTRAINT "Tab_lectureId_fkey" FOREIGN KEY ("lectureId") REFERENCES "public"."Lecture"("lecture_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Subtab" ADD CONSTRAINT "Subtab_Tab_id_fkey" FOREIGN KEY ("Tab_id") REFERENCES "public"."Tab"("tab_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Attachment" ADD CONSTRAINT "Attachment_subtabId_fkey" FOREIGN KEY ("subtabId") REFERENCES "public"."Subtab"("subtab_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Assessment" ADD CONSTRAINT "Assessment_tabId_fkey" FOREIGN KEY ("tabId") REFERENCES "public"."Tab"("tab_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Assessment" ADD CONSTRAINT "Assessment_subtabId_fkey" FOREIGN KEY ("subtabId") REFERENCES "public"."Subtab"("subtab_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Question" ADD CONSTRAINT "Question_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "public"."Assessment"("assessment_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Option" ADD CONSTRAINT "Option_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "public"."Question"("question_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Answer" ADD CONSTRAINT "Answer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "public"."Question"("question_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Answer" ADD CONSTRAINT "Answer_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "public"."Option"("option_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."AssessmentResult" ADD CONSTRAINT "AssessmentResult_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "public"."Assessment"("assessment_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."UserAssessmentSession" ADD CONSTRAINT "UserAssessmentSession_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "public"."Assessment"("assessment_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ChatRoom" ADD CONSTRAINT "ChatRoom_lectureId_fkey" FOREIGN KEY ("lectureId") REFERENCES "public"."Lecture"("lecture_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Message" ADD CONSTRAINT "Message_chatRoomId_fkey" FOREIGN KEY ("chatRoomId") REFERENCES "public"."ChatRoom"("chatroom_id") ON DELETE CASCADE ON UPDATE CASCADE;
