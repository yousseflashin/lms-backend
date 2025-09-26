// utils/assessmentAutoMarking.js
const prisma = require("../configs/prismaClient");
const logger = require("../configs/logger");

/**
 * Auto-submit and mark expired assessment sessions
 * This function should be called periodically (e.g., via cron job)
 */
const processExpiredSessions = async () => {
  try {
    const now = new Date();

    // Find all sessions that should be expired
    const expiredSessions = await prisma.userAssessmentSession.findMany({
      where: {
        status: 'IN_PROGRESS',
        timeUpAt: {
          lte: now
        }
      },
      include: {
        assessment: {
          include: {
            questions: {
              include: { options: true }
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

    logger.info(`Found ${expiredSessions.length} expired assessment sessions to process`);

    for (const session of expiredSessions) {
      try {
        await autoSubmitExpiredSession(session);
        logger.info(`Auto-submitted expired session: ${session.session_id}`);
      } catch (error) {
        logger.error(`Failed to auto-submit session ${session.session_id}:`, error);
      }
    }

    return expiredSessions.length;
  } catch (error) {
    logger.error("Error processing expired sessions:", error);
    throw error;
  }
};

/**
 * Auto-submit a specific expired session
 * @param {Object} session - Session object with assessment and answers
 */
const autoSubmitExpiredSession = async (session) => {
  const { scoreObtained, maxScore } = calculateAssessmentScore(
    session.assessment.questions,
    session.answers
  );

  await prisma.$transaction(async (tx) => {
    // Update session status to expired
    await tx.userAssessmentSession.update({
      where: { session_id: session.session_id },
      data: {
        status: 'EXPIRED',
        submittedAt: new Date()
      }
    });

    // Create assessment result
    await tx.assessmentResult.create({
      data: {
        userId: session.userId,
        assessmentId: session.assessmentId,
        sessionId: session.session_id,
        scoreObtained,
        maxScore,
        completedAt: new Date()
      }
    });
  });
};

/**
 * Force expire a specific session (called manually)
 * @param {string} sessionId - Session ID to expire
 * @returns {Object} - Result details
 */
const forceExpireSession = async (sessionId) => {
  try {
    const session = await prisma.userAssessmentSession.findUnique({
      where: { session_id: sessionId },
      include: {
        assessment: {
          include: {
            questions: {
              include: { options: true }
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
      throw new Error("Session not found");
    }

    if (session.status !== 'IN_PROGRESS') {
      throw new Error(`Session is already ${session.status.toLowerCase()}`);
    }

    await autoSubmitExpiredSession(session);

    return {
      session_id: sessionId,
      userId: session.userId,
      assessmentId: session.assessmentId,
      expiredAt: new Date(),
      scoreObtained: calculateAssessmentScore(session.assessment.questions, session.answers).scoreObtained,
      maxScore: calculateAssessmentScore(session.assessment.questions, session.answers).maxScore
    };
  } catch (error) {
    logger.error(`Failed to force expire session ${sessionId}:`, error);
    throw error;
  }
};

/**
 * Calculate assessment score for auto-marking
 * @param {Array} questions - Assessment questions
 * @param {Array} userAnswers - User's answers
 * @returns {Object} - Score calculation results
 */
const calculateAssessmentScore = (questions, userAnswers) => {
  let scoreObtained = 0;
  let maxScore = 0;

  // Create answer lookup map
  const answersMap = new Map();
  userAnswers.forEach(answer => {
    answersMap.set(answer.questionId, answer);
  });

  questions.forEach(question => {
    const questionScore = question.scoreValue || 1;
    maxScore += questionScore;

    const userAnswer = answersMap.get(question.question_id);
    if (userAnswer && userAnswer.isCorrect) {
      scoreObtained += questionScore;
    }
  });

  return { scoreObtained, maxScore };
};

/**
 * Get sessions that will expire soon (for notifications)
 * @param {number} minutesBefore - How many minutes before expiry to check
 * @returns {Array} - Sessions expiring soon
 */
const getSessionsExpiringSoon = async (minutesBefore = 5) => {
  try {
    const now = new Date();
    const soonTime = new Date(now.getTime() + minutesBefore * 60 * 1000);

    const expiringSessions = await prisma.userAssessmentSession.findMany({
      where: {
        status: 'IN_PROGRESS',
        timeUpAt: {
          gte: now,
          lte: soonTime
        }
      },
      include: {
        user: {
          select: {
            user_id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        assessment: {
          select: {
            assessment_id: true,
            title: true
          }
        }
      }
    });

    return expiringSessions;
  } catch (error) {
    logger.error("Error getting sessions expiring soon:", error);
    throw error;
  }
};

/**
 * Clean up old expired sessions (housekeeping)
 * @param {number} daysOld - Remove sessions older than this many days
 * @returns {number} - Number of sessions cleaned up
 */
const cleanupOldSessions = async (daysOld = 30) => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await prisma.userAssessmentSession.deleteMany({
      where: {
        status: {
          in: ['EXPIRED', 'SUBMITTED', 'CANCELLED']
        },
        createdAt: {
          lt: cutoffDate
        }
      }
    });

    logger.info(`Cleaned up ${result.count} old assessment sessions`);
    return result.count;
  } catch (error) {
    logger.error("Error cleaning up old sessions:", error);
    throw error;
  }
};

module.exports = {
  processExpiredSessions,
  autoSubmitExpiredSession,
  forceExpireSession,
  getSessionsExpiringSoon,
  cleanupOldSessions
};