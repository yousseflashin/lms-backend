// controllers/questions/getQuestions.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_400_BAD_REQUEST,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const getQuestions = async (req, res) => {
  try {
    const { assessmentId } = req.query;
    if (!assessmentId) {
      return ApiError(res, "assessmentId is required", HTTP_400_BAD_REQUEST);
    }

    const questions = await prisma.question.findMany({
      where: { assessmentId },
      include: { options: true },
      orderBy: { order: "asc" },
    });

    return ApiSuccess(res, questions, "Questions retrieved", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error("Get Questions Error:", err);
    return ApiError(res, "Failed to get questions", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = getQuestions;
