// controllers/assessments/submitAssessment.controller.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_403_FORBIDDEN,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const { checkSessionValidity } = require("../../../utils/assessmentTimeUtils");

/**
 * Submit assessment for final marking
 * Body: { assessmentId }
 * Auth: req.user.user_id
 * 
 * Returns: assessment result with scores and correct answers
 */
const submitAssessment = async (req, res) => {
  try {
    const userId = req.user?.user_id;
    const { assessmentId } = req.body;

    if (!userId) {
      return ApiError(res, "Authentication required", HTTP_400_BAD_REQUEST);
    }
    if (!assessmentId) {
      return ApiError(res, "Assessment ID is required", HTTP_400_BAD_REQUEST);
    }

    // Get active session with all related data
    const session = await prisma.userAssessmentSession.findFirst({
      where: {
        userId,
        assessmentId,
        status: 'IN_PROGRESS'
      },
      include: {
        assessment: {
          include: {
            questions: {
              include: { options: true },
              orderBy: { order: "asc" }
            }
          }
        },
        answers: {
          include: {
            question: true,
            option: true
          }
        }
      }
    });

    if (!session) {
      return ApiError(res, "No active session found for this assessment", HTTP_403_FORBIDDEN);
    }

    // Check if already submitted (prevent double submission)
    const existingResult = await prisma.assessmentResult.findUnique({
      where: {
        userId_assessmentId: { userId, assessmentId }
      }
    });

    if (existingResult) {
      return ApiError(res, "Assessment already submitted", HTTP_400_BAD_REQUEST);
    }

    // Calculate scores
    const { scoreObtained, maxScore, questionResults } = calculateAssessmentScore(
      session.assessment.questions,
      session.answers
    );

    // Create database transaction for submission
    const result = await prisma.$transaction(async (tx) => {
      // Update session status
      const updatedSession = await tx.userAssessmentSession.update({
        where: { session_id: session.session_id },
        data: {
          status: 'SUBMITTED',
          submittedAt: new Date()
        }
      });

      // Create assessment result
      const assessmentResult = await tx.assessmentResult.create({
        data: {
          userId,
          assessmentId,
          sessionId: session.session_id,
          scoreObtained,
          maxScore,
          completedAt: new Date()
        }
      });

      return { updatedSession, assessmentResult };
    });

    // Prepare response with complete assessment data including correct answers
    const isAdmin = req.user.role === 'ADMIN';

    // Create a map of user answers for quick lookup
    const answersMap = new Map();
    session.answers.forEach(answer => {
      answersMap.set(answer.questionId, answer);
    });

    // Filter assessment data
    const filteredAssessment = {
      assessment_id: session.assessment.assessment_id,
      title: session.assessment.title,
      type: session.assessment.type,
      timeType: session.assessment.timeType,
      durationMinutes: session.assessment.durationMinutes,
      createdAt: session.assessment.createdAt,
      updatedAt: session.assessment.updatedAt,
      // Add time information for interval type assessments
      ...(session.assessment.timeType === 'INTERVAL' && {
        startTime: session.assessment.startTime,
        endTime: session.assessment.endTime
      }),
      // Admin-only fields
      ...(isAdmin && {
        isImmediateFeedback: session.assessment.isImmediateFeedback,
        solutionVideoUrl: session.assessment.solutionVideoUrl,
        tabId: session.assessment.tabId,
        subtabId: session.assessment.subtabId
      })
    };

    // Filter questions - show correct answers after submission
    const filteredQuestions = session.assessment.questions.map(question => {
      const userAnswer = answersMap.get(question.question_id);
      
      return {
        question_id: question.question_id,
        text: question.text,
        imageUrl: question.imageUrl,
        order: question.order,
        // Add user's answer if available
        ...(userAnswer && {
          userAnswer: {
            answer_id: userAnswer.answer_id,
            optionId: userAnswer.optionId,
            isCorrect: userAnswer.isCorrect, // Show correctness after submission
            createdAt: userAnswer.createdAt
          }
        }),
        // Admin-only fields
        ...(isAdmin && {
          scoreValue: question.scoreValue,
          assessmentId: question.assessmentId
        }),
        options: question.options.map(option => ({
          option_id: option.option_id,
          text: option.text,
          imageUrl: option.imageUrl,
          isCorrect: option.isCorrect, // Show correct answers after submission
          // Admin-only fields
          ...(isAdmin && {
            questionId: option.questionId,
            createdAt: option.createdAt
          })
        }))
      };
    });

    // Filter session data
    const filteredSession = {
      session_id: result.updatedSession.session_id,
      startedAt: result.updatedSession.startedAt,
      status: result.updatedSession.status,
      totalDurationMinutes: result.updatedSession.totalDurationMinutes,
      ...(result.updatedSession.timeUpAt && { timeUpAt: result.updatedSession.timeUpAt }),
      ...(result.updatedSession.submittedAt && { submittedAt: result.updatedSession.submittedAt }),
      // Admin-only fields
      ...(isAdmin && {
        userId: result.updatedSession.userId,
        assessmentId: result.updatedSession.assessmentId,
        createdAt: result.updatedSession.createdAt,
        updatedAt: result.updatedSession.updatedAt
      })
    };

    // Filter result data
    const filteredResult = {
      AssessmentResult_id: result.assessmentResult.AssessmentResult_id,
      scoreObtained: result.assessmentResult.scoreObtained,
      maxScore: result.assessmentResult.maxScore,
      completedAt: result.assessmentResult.completedAt,
      percentage: result.assessmentResult.maxScore > 0
        ? Math.round((result.assessmentResult.scoreObtained / result.assessmentResult.maxScore) * 100)
        : 0,
      // Admin-only fields
      ...(isAdmin && {
        userId: result.assessmentResult.userId,
        assessmentId: result.assessmentResult.assessmentId,
        sessionId: result.assessmentResult.sessionId
      })
    };

    const response = {
      assessment: filteredAssessment,
      questions: filteredQuestions,
      session: filteredSession,
      result: filteredResult
    };

    // Add detailed question-by-question results
    response.questionResults = questionResults;

    // Add performance summary
    response.summary = {
      totalQuestions: session.assessment.questions.length,
      answeredQuestions: session.answers.length,
      correctAnswers: scoreObtained,
      score: `${scoreObtained}/${maxScore}`,
      percentage: maxScore > 0 ? Math.round((scoreObtained / maxScore) * 100) : 0,
      grade: calculateGrade(scoreObtained, maxScore)
    };

    return ApiSuccess(res, response, "Assessment submitted successfully", HTTP_200_SUCCESS);

  } catch (err) {
    logger.error("Submit Assessment Error:", err);
    return ApiError(res, "Failed to submit assessment", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

/**
 * Calculate assessment score and detailed results
 * @param {Array} questions - Assessment questions
 * @param {Array} userAnswers - User's answers
 * @returns {Object} - Score calculation results
 */
const calculateAssessmentScore = (questions, userAnswers) => {
  let scoreObtained = 0;
  let maxScore = 0;
  const questionResults = [];

  // Create answer lookup map
  const answersMap = new Map();
  userAnswers.forEach(answer => {
    answersMap.set(answer.questionId, answer);
  });

  questions.forEach(question => {
    const questionScore = question.scoreValue || 1;
    maxScore += questionScore;

    const userAnswer = answersMap.get(question.question_id);
    const correctOption = question.options.find(opt => opt.isCorrect);

    const questionResult = {
      question_id: question.question_id,
      text: question.text,
      scoreValue: questionScore,
      userAnswered: !!userAnswer,
      isCorrect: userAnswer ? userAnswer.isCorrect : false,
      scoreObtained: (userAnswer && userAnswer.isCorrect) ? questionScore : 0,
      correctOption: correctOption ? {
        option_id: correctOption.option_id,
        text: correctOption.text
      } : null,
      userOption: userAnswer ? {
        option_id: userAnswer.option.option_id,
        text: userAnswer.option.text
      } : null
    };

    if (userAnswer && userAnswer.isCorrect) {
      scoreObtained += questionScore;
    }

    questionResults.push(questionResult);
  });

  return { scoreObtained, maxScore, questionResults };
};

/**
 * Calculate letter grade based on percentage
 * @param {number} scoreObtained - Score obtained
 * @param {number} maxScore - Maximum possible score
 * @returns {string} - Letter grade
 */
const calculateGrade = (scoreObtained, maxScore) => {
  if (maxScore === 0) return 'N/A';

  const percentage = (scoreObtained / maxScore) * 100;

  if (percentage >= 90) return 'A';
  if (percentage >= 80) return 'B';
  if (percentage >= 70) return 'C';
  if (percentage >= 60) return 'D';
  return 'F';
};

module.exports = submitAssessment;