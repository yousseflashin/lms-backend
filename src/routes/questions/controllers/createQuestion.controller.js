const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_201_CREATED,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const path = require("path");
const fs = require("fs/promises");
const { getImageFolder } = require("../../../utils/storageCreation");
const { updateAssessmentReadiness } = require("../../../utils/assessmentValidation");

/**
 * Create question ONLY (Clean Architecture)
 * Body: {
 *   assessmentId: string,
 *   text: string
 * }
 * 
 * Next steps after creating question:
 * 1. Use /api/options/add-option to add options to this question
 * 2. Use /api/options/set-correct to mark the correct option
 */
const createQuestion = async (req, res) => {
  try {
    const { assessmentId, text } = req.body;

    if (!assessmentId || !text) {
      return ApiError(res, "assessmentId and text are required", HTTP_400_BAD_REQUEST);
    }

    // Verify assessment exists
    const assessment = await prisma.assessment.findUnique({
      where: { assessment_id: assessmentId },
    });
    if (!assessment) {
      return ApiError(res, "Assessment not found", HTTP_400_BAD_REQUEST);
    }

    // Create question WITHOUT options (clean separation)
    let question = await prisma.question.create({
      data: {
        assessmentId,
        text,
      },
    });

    // If image is uploaded
    if (req.file) {
      try {
        const { absolutePath, relativePath } = await getImageFolder("question", {
          assessmentsId: assessmentId,
          questionId: question.question_id,
        });

        const finalAbsolute = path.join(absolutePath, req.file.filename);
        const finalRelative = path.join(relativePath, req.file.filename);

        await fs.rename(req.file.path, finalAbsolute);

        question = await prisma.question.update({
          where: { question_id: question.question_id },
          data: { imageUrl: finalRelative },
        });
      } catch (err) {
        logger.error(`Question image move error: ${err.message}`);
        // Don’t fail completely if only image move fails
      }
    }

    // Update assessment readiness status (async, don't wait)
    updateAssessmentReadiness(assessmentId).catch(err =>
      logger.error('Failed to update assessment readiness:', err)
    );

    return ApiSuccess(res, question, "Question created successfully. Use /api/options/add-option to add options.", HTTP_201_CREATED);
  } catch (err) {
    logger.error("Create Question Error:", err);
    return ApiError(res, "Failed to create question", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = createQuestion;
