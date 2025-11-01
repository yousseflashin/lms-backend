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

    logger.info("Get Options Request:", { optionId, questionId });

    // Determine the target option ID (query param takes priority)
    const targetOptionId = optionId;

    // Build where clause
    let whereClause = {};

    if (targetOptionId) {
      // Get specific option by ID
      whereClause.option_id = targetOptionId;
      logger.info("Searching for specific option:", targetOptionId);
    } else if (questionId) {
      // Filter by question ID
      whereClause.questionId = questionId;
      logger.info("Searching for options by questionId:", questionId);

      // First check if the question exists
      const questionExists = await prisma.question.findUnique({
        where: { question_id: questionId },
      });

      if (!questionExists) {
        logger.warn("Question not found:", questionId);
        return ApiError(res, "Question not found", HTTP_404_NOT_FOUND);
      }

      logger.info("Question exists, proceeding with options query");
    }
    // If no filters, get all options

    // Define include options for related data
    const includeOptions = {
      question: {
        select: {
          question_id: true,
          text: true,
          assessmentId: true,
        },
      },
    };

    if (targetOptionId) {
      // Get single option
      const option = await prisma.option.findUnique({
        where: { option_id: targetOptionId },
        include: includeOptions,
      });

      if (!option) {
        return ApiError(res, "Option not found", HTTP_404_NOT_FOUND);
      }

      return ApiSuccess(
        res,
        option,
        "Option retrieved successfully",
        HTTP_200_SUCCESS
      );
    } else {
      // Get multiple options
      logger.info("Executing database query with whereClause:", whereClause);

      const options = await prisma.option.findMany({
        where: whereClause,
        include: includeOptions,
        orderBy: { createdAt: "asc" },
      });

      logger.info("Database query result:", { count: options.length, options });

      let message = "Options retrieved successfully";
      if (questionId) {
        message = `Options for question ${questionId} retrieved successfully`;
      }

      return ApiSuccess(res, options, message, HTTP_200_SUCCESS);
    }
  } catch (err) {
    logger.error("Get Options Error:", err);
    return ApiError(
      res,
      "Failed to get options",
      HTTP_500_INTERNAL_SERVER_ERROR
    );
  }
};

module.exports = getOptions;
