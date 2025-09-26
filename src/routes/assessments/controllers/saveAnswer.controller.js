// controllers/assessments/saveAnswer.controller.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_201_CREATED,
  HTTP_200_SUCCESS,
  HTTP_403_FORBIDDEN,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const { checkSessionValidity } = require("../../../utils/assessmentTimeUtils");

/**
 * Save or update an answer during assessment session
 * Body: { assessmentId, questionId, optionId }
 * Auth: req.user.user_id
 * 
 * Returns: answer details, immediate feedback (if enabled)
 */
const saveAnswer = async (req, res) => {
  try {
    const userId = req.user?.user_id;
    const { assessmentId, questionId, optionId } = req.body;

    if (!userId) {
      return ApiError(res, "Authentication required", HTTP_400_BAD_REQUEST);
    }
    if (!assessmentId || !questionId || !optionId) {
      return ApiError(res, "Assessment ID, question ID, and option ID are required", HTTP_400_BAD_REQUEST);
    }

    // Get active session
    const session = await prisma.userAssessmentSession.findFirst({
      where: {
        userId,
        assessmentId,
        status: 'IN_PROGRESS'
      },
      include: {
        assessment: true
      }
    });

    if (!session) {
      return ApiError(res, "No active session found for this assessment", HTTP_403_FORBIDDEN);
    }

    // Check session validity
    const sessionValidity = checkSessionValidity(session);
    if (!sessionValidity.valid) {
      // Auto-expire the session
      await prisma.userAssessmentSession.update({
        where: { session_id: session.session_id },
        data: { status: 'EXPIRED' }
      });

      return ApiError(res, sessionValidity.reason, HTTP_403_FORBIDDEN);
    }

    // Validate question belongs to this assessment
    const question = await prisma.question.findFirst({
      where: {
        question_id: questionId,
        assessmentId
      }
    });

    if (!question) {
      return ApiError(res, "Question not found in this assessment", HTTP_400_BAD_REQUEST);
    }

    // Validate option belongs to this question
    const option = await prisma.option.findFirst({
      where: {
        option_id: optionId,
        questionId
      }
    });

    if (!option) {
      return ApiError(res, "Option not found for this question", HTTP_400_BAD_REQUEST);
    }

    // Check if answer already exists for this session and question
    const existingAnswer = await prisma.answer.findFirst({
      where: {
        userId,
        questionId,
        sessionId: session.session_id
      }
    });

    let answer;
    const isCorrect = option.isCorrect;

    if (existingAnswer) {
      // Update existing answer
      answer = await prisma.answer.update({
        where: { answer_id: existingAnswer.answer_id },
        data: {
          optionId,
          isCorrect,
          createdAt: new Date() // Update timestamp for last modification
        }
      });
    } else {
      // Create new answer
      answer = await prisma.answer.create({
        data: {
          userId,
          questionId,
          optionId,
          sessionId: session.session_id,
          isCorrect
        }
      });
    }

    // Prepare response
    const response = {
      answer_id: answer.answer_id,
      questionId: answer.questionId,
      optionId: answer.optionId,
      savedAt: answer.createdAt,
      session_id: session.session_id
    };

    // Add immediate feedback if enabled for this assessment
    if (session.assessment.isImmediateFeedback) {
      response.feedback = {
        isCorrect,
        correctOptionId: option.isCorrect ? optionId : null
      };

      // If answer is wrong and immediate feedback is on, find correct option
      if (!isCorrect) {
        const correctOption = await prisma.option.findFirst({
          where: {
            questionId,
            isCorrect: true
          }
        });

        if (correctOption) {
          response.feedback.correctOptionId = correctOption.option_id;
        }
      }
    }

    const statusCode = existingAnswer ? HTTP_200_SUCCESS : HTTP_201_CREATED;
    const message = existingAnswer ? "Answer updated successfully" : "Answer saved successfully";

    return ApiSuccess(res, response, message, statusCode);

  } catch (err) {
    logger.error("Save Answer Error:", err);
    return ApiError(res, "Failed to save answer", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = saveAnswer;