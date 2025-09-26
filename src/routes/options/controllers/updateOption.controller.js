// controllers/options/updateOption.controller.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_404_NOT_FOUND,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const { getImageFolder } = require("../../../utils/storageCreation");
const fs = require("fs").promises;
const path = require("path");

/**
 * Update option by ID
 * Params: { option_id: string }
 * Body: { text?: string }
 * File: image (optional)
 * 
 * Note: Cannot update isCorrect - use /api/options/set-correct instead
 */
const updateOption = async (req, res) => {
  try {
    const { option_id } = req.params;
    const { text } = req.body;

    if (!option_id) {
      return ApiError(res, "Option ID is required", HTTP_400_BAD_REQUEST);
    }

    if (!text && !req.file) {
      return ApiError(res, "At least one field (text or image file) is required", HTTP_400_BAD_REQUEST);
    }

    // Check if option exists
    const existingOption = await prisma.option.findUnique({
      where: { option_id },
      include: {
        question: {
          select: {
            assessmentId: true,
            question_id: true
          }
        }
      }
    });

    if (!existingOption) {
      return ApiError(res, "Option not found", HTTP_404_NOT_FOUND);
    }

    // Handle image replacement like questions do
    if (req.file) {
      try {
        // Remove old image if it exists
        if (existingOption.imageUrl) {
          const oldPath = path.join(process.cwd(), existingOption.imageUrl);
          await fs.unlink(oldPath).catch(() => { }); // Ignore if file doesn't exist
        }

        const { absolutePath, relativePath } = await getImageFolder("option", {
          assessmentsId: existingOption.question.assessmentId,
          questionId: existingOption.questionId,
          optionId: option_id,
        });

        const finalAbsolute = path.join(absolutePath, req.file.filename);
        const finalRelative = path.join(relativePath, req.file.filename);

        await fs.rename(req.file.path, finalAbsolute);

        // Update option with new image
        const updatedOption = await prisma.option.update({
          where: { option_id },
          data: {
            text: text || existingOption.text,
            imageUrl: finalRelative
          },
        });

        return ApiSuccess(res, updatedOption, "Option updated successfully", HTTP_200_SUCCESS);
      } catch (err) {
        logger.error(`Option image update error: ${err.message}`);
        return ApiError(res, "Failed to update option image", HTTP_500_INTERNAL_SERVER_ERROR);
      }
    }

    // Update only text if no image
    const updateData = {};
    if (text !== undefined) updateData.text = text;

    const updatedOption = await prisma.option.update({
      where: { option_id },
      data: updateData,
      include: {
        question: {
          select: {
            question_id: true,
            text: true,
            assessmentId: true
          }
        }
      }
    });

    return ApiSuccess(res, updatedOption, "Option updated successfully", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error("Update Option Error:", err);
    return ApiError(res, "Failed to update option", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = updateOption;