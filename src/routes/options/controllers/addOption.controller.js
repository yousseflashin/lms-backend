// controllers/options/addOption.controller.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_201_CREATED,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const { getImageFolder } = require("../../../utils/storageCreation");
const fs = require("fs").promises;
const path = require("path");
const { updateAssessmentReadiness } = require("../../../utils/assessmentValidation");

/**
 * Add an option to a question (Clean Architecture)
 * Body: {
 *   questionId: string,
 *   text?: string
 * }
 * File: image (optional)
 * 
 * All options default to isCorrect: false
 * Use /api/options/set-correct to mark the correct option later
 */
const addOption = async (req, res) => {
  try {
    const { questionId, text } = req.body;

    // Validate required fields
    if (!questionId) {
      return ApiError(res, "questionId is required", HTTP_400_BAD_REQUEST);
    }

    if (!text && !req.file) {
      return ApiError(res, "text or image file is required", HTTP_400_BAD_REQUEST);
    }

    // Verify question exists
    const question = await prisma.question.findUnique({
      where: { question_id: questionId },
    });
    if (!question) {
      return ApiError(res, "Question not found", HTTP_400_BAD_REQUEST);
    }

    // Create option WITHOUT image first (like questions do)
    let option = await prisma.option.create({
      data: {
        questionId,
        text: text || null,
        isCorrect: false, // Always defaults to false
      },
    });

    // If image is uploaded, handle it like questions
    if (req.file) {
      try {
        // Get question info for folder structure
        const questionInfo = await prisma.question.findUnique({
          where: { question_id: questionId },
          select: { assessmentId: true }
        });

        const { absolutePath, relativePath } = await getImageFolder("option", {
          assessmentsId: questionInfo.assessmentId,
          questionId: questionId,
          optionId: option.option_id,
        });

        const finalAbsolute = path.join(absolutePath, req.file.filename);
        const finalRelative = path.join(relativePath, req.file.filename);

        await fs.rename(req.file.path, finalAbsolute);

        // Update option with image URL
        option = await prisma.option.update({
          where: { option_id: option.option_id },
          data: { imageUrl: finalRelative },
        });
      } catch (err) {
        logger.error(`Option image move error: ${err.message}`);
        // Don't fail completely if only image move fails
      }
    }

    logger.info(`Option added to question ${questionId}: ${option.option_id}`);

    // Update assessment readiness status (async, don't wait)
    updateAssessmentReadiness(question.assessmentId).catch(err =>
      logger.error('Failed to update assessment readiness:', err)
    );

    return ApiSuccess(
      res,
      option,
      "Option added successfully. Use /api/options/set-correct to mark it as correct if needed.",
      HTTP_201_CREATED
    );

  } catch (err) {
    logger.error("Add Option Error:", err);
    return ApiError(res, "Failed to add option", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = addOption;