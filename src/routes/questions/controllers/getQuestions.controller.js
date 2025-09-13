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
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("assessmentId is required"));
    }

    const questions = await prisma.question.findMany({
      where: { assessmentId },
      include: { options: true },
      orderBy: { order: "asc" },
    });

    return res
      .status(HTTP_200_SUCCESS)
      .json(new ApiSuccess("Questions retrieved", questions));
  } catch (err) {
    logger.error("Get Questions Error:", err);
    return res
      .status(HTTP_500_INTERNAL_SERVER_ERROR)
      .json(new ApiError("Failed to get questions"));
  }
};

module.exports = getQuestions;
