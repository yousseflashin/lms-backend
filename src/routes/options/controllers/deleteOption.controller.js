// controllers/options/deleteOption.controller.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_404_NOT_FOUND,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const { updateAssessmentReadiness } = require("../../../utils/assessmentValidation");

/**
 * Delete option by ID
 * Params: { option_id: string }
 */
const deleteOption = async (req, res) => {
  try {
    const { option_id } = req.params;

    if (!option_id) {
      return ApiError(res, "Option ID is required", HTTP_400_BAD_REQUEST);
    }

    // Check if option exists
    const existingOption = await prisma.option.findUnique({
      where: { option_id },
      include: {
        question: {
          include: {
            options: true
          }
        }
      }
    });

    if (!existingOption) {
      return ApiError(res, "Option not found", HTTP_404_NOT_FOUND);
    }

    // Check if this is the only option for the question
    if (existingOption.question.options.length <= 2) {
      return ApiError(res, "Cannot delete option. Questions must have at least 2 options", HTTP_400_BAD_REQUEST);
    }

    // If deleting the correct option, we need to ensure another option is marked as correct
    if (existingOption.isCorrect) {
      // Find another option in the same question to mark as correct
      const otherOption = existingOption.question.options.find(
        opt => opt.option_id !== option_id
      );

      if (otherOption) {
        await prisma.option.update({
          where: { option_id: otherOption.option_id },
          data: { isCorrect: true }
        });
      }
    }

    // Delete the option
    await prisma.option.delete({
      where: { option_id }
    });

    logger.info(`Option deleted: ${option_id}`);

    // Update assessment readiness status (async, don't wait)
    updateAssessmentReadiness(existingOption.question.assessmentId).catch(err =>
      logger.error('Failed to update assessment readiness:', err)
    );

    return ApiSuccess(res, { option_id }, "Option deleted successfully", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error("Delete Option Error:", err);
    return ApiError(res, "Failed to delete option", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = deleteOption;