// controllers/options/getOptions.controller.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_404_NOT_FOUND,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

/**
 * Get options with flexible filtering
 * Query params: 
 *   - optionId?: string (get specific option)
 *   - questionId?: string (filter by question)
 * Route params:
 *   - option_id?: string (alternative way to get specific option)
 */
const getOptions = async (req, res) => {
  try {
    const { optionId, questionId } = req.query;

    // Determine the target option ID (query param takes priority)
    const targetOptionId = optionId;

    // Build where clause
    let whereClause = {};

    if (targetOptionId) {
      // Get specific option by ID
      whereClause.option_id = targetOptionId;
    } else if (questionId) {
      // Filter by question ID
      whereClause.questionId = questionId;
    }
    // If no filters, get all options

    // Define include options for related data
    const includeOptions = {
      question: {
        select: {
          question_id: true,
          text: true,
          assessmentId: true,
          assessment: {
            select: {
              assessmentId: true,
              title: true,
              type: true
            }
          }
        }
      }
    };

    if (targetOptionId) {
      // Get single option
      const option = await prisma.option.findUnique({
        where: { option_id: targetOptionId },
        include: includeOptions
      });

      if (!option) {
        return ApiError(res, "Option not found", HTTP_404_NOT_FOUND);
      }

      return ApiSuccess(res, option, "Option retrieved successfully", HTTP_200_SUCCESS);
    } else {
      // Get multiple options
      const options = await prisma.option.findMany({
        where: whereClause,
        include: includeOptions,
        orderBy: { createdAt: 'asc' }
      });

      let message = "Options retrieved successfully";
      if (questionId) {
        message = `Options for question ${questionId} retrieved successfully`;
      }

      return ApiSuccess(res, options, message, HTTP_200_SUCCESS);
    }
  } catch (err) {
    logger.error("Get Options Error:", err);
    return ApiError(res, "Failed to get options", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = getOptions;