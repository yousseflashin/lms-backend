// utils/assessmentValidation.js
const prisma = require("../configs/prismaClient");
const logger = require("../configs/logger");

/**
 * Validates if an assessment is ready for students
 * - Must have at least one question
 * - Each question must have at least one correct option
 * - Each question must have at least one option
 * @param {string} assessmentId - Assessment ID to validate
 * @returns {Object} - { isReady: boolean, issues: string[] }
 */
const validateAssessmentReadiness = async (assessmentId) => {
  try {
    const assessment = await prisma.assessment.findUnique({
      where: { assessment_id: assessmentId },
      include: {
        questions: {
          include: { options: true }
        }
      }
    });

    if (!assessment) {
      return { isReady: false, issues: ['Assessment not found'] };
    }

    const issues = [];

    // Check if assessment has questions
    if (assessment.questions.length === 0) {
      issues.push('Assessment has no questions');
    }

    // Check each question has at least one correct option
    assessment.questions.forEach((question, index) => {
      const correctOptions = question.options.filter(option => option.isCorrect);

      if (question.options.length === 0) {
        issues.push(`Question ${index + 1} has no options`);
      } else if (correctOptions.length === 0) {
        issues.push(`Question ${index + 1} has no correct answer`);
      }
    });

    const isReady = issues.length === 0;

    return { isReady, issues };
  } catch (error) {
    logger.error('Error validating assessment readiness:', error);
    return { isReady: false, issues: ['Validation error occurred'] };
  }
};

/**
 * Updates assessment readiness status in database
 * Automatically called when questions or options are modified
 * @param {string} assessmentId - Assessment ID to update
 * @returns {Object} - { isReady: boolean, issues: string[], updated: boolean }
 */
const updateAssessmentReadiness = async (assessmentId) => {
  try {
    const validation = await validateAssessmentReadiness(assessmentId);

    // Get current readiness status
    const currentAssessment = await prisma.assessment.findUnique({
      where: { assessment_id: assessmentId },
      select: { isReady: true }
    });

    const wasReady = currentAssessment?.isReady || false;
    const needsUpdate = wasReady !== validation.isReady;

    if (needsUpdate) {
      await prisma.assessment.update({
        where: { assessment_id: assessmentId },
        data: { isReady: validation.isReady }
      });

      logger.info(`Assessment ${assessmentId} readiness changed: ${wasReady} → ${validation.isReady}`);
    }

    if (!validation.isReady && validation.issues.length > 0) {
      logger.warn(`Assessment ${assessmentId} readiness issues:`, validation.issues);
    }

    return {
      isReady: validation.isReady,
      issues: validation.issues,
      updated: needsUpdate
    };
  } catch (error) {
    logger.error('Error updating assessment readiness:', error);
    return { isReady: false, issues: ['Validation error occurred'], updated: false };
  }
};

/**
 * Validates question has at least one correct option
 * @param {Array} options - Array of option objects
 * @returns {Object} - { isValid: boolean, message?: string }
 */
const validateQuestionOptions = (options) => {
  if (!options || options.length === 0) {
    return { isValid: false, message: 'Question must have at least one option' };
  }

  const correctOptions = options.filter(option => option.isCorrect);
  if (correctOptions.length === 0) {
    return { isValid: false, message: 'Question must have at least one correct answer' };
  }

  return { isValid: true };
};

/**
 * Validates immediate feedback settings based on assessment type
 * @param {string} type - Assessment type (TEST, EXAM, QUIZ)
 * @param {boolean} isImmediateFeedback - Requested feedback setting
 * @returns {Object} - { isValid: boolean, correctedValue?: boolean, message?: string }
 */
const validateImmediateFeedback = (type, isImmediateFeedback) => {
  if (type === 'TEST') {
    // TEST assessments MUST have immediate feedback (cannot be overridden)
    if (isImmediateFeedback === false) {
      return {
        isValid: false,
        correctedValue: true,
        message: 'TEST assessments always provide immediate feedback and cannot be disabled'
      };
    }
    return { isValid: true, correctedValue: true };
  }

  // EXAM and QUIZ can have configurable immediate feedback
  return { isValid: true };
};

/**
 * Gets assessment readiness info for display purposes
 * Used by GET endpoints to show current status
 * @param {string} assessmentId - Assessment ID
 * @returns {Object} - { isReady: boolean, issues: string[], questionCount: number, readyQuestions: number }
 */
const getAssessmentReadinessInfo = async (assessmentId) => {
  try {
    const validation = await validateAssessmentReadiness(assessmentId);

    const assessment = await prisma.assessment.findUnique({
      where: { assessment_id: assessmentId },
      select: {
        questions: {
          include: { options: true }
        }
      }
    });

    const questionCount = assessment?.questions.length || 0;
    const readyQuestions = assessment?.questions.filter(q => {
      const hasOptions = q.options.length > 0;
      const hasCorrectAnswer = q.options.some(opt => opt.isCorrect);
      return hasOptions && hasCorrectAnswer;
    }).length || 0;

    return {
      isReady: validation.isReady,
      issues: validation.issues,
      questionCount,
      readyQuestions
    };
  } catch (error) {
    logger.error('Error getting assessment readiness info:', error);
    return {
      isReady: false,
      issues: ['Unable to check readiness'],
      questionCount: 0,
      readyQuestions: 0
    };
  }
};

module.exports = {
  validateAssessmentReadiness,
  updateAssessmentReadiness,
  validateQuestionOptions,
  validateImmediateFeedback,
  getAssessmentReadinessInfo
};