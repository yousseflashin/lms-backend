const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_400_BAD_REQUEST,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const path = require("path");
const fs = require("fs/promises");
const { BASE_UPLOAD_DIR } = require("../../../utils/storageCreation");

const deleteQuestion = async (req, res) => {
  try {
    const { questionId } = req.body;

    if (!questionId) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("questionId is required"));
    }

    const existing = await prisma.question.findUnique({
      where: { question_id: questionId },
    });

    if (!existing) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("Question not found"));
    }

    // Delete image file if it exists
    if (existing.imageUrl) {
      const absPath = path.join(
        BASE_UPLOAD_DIR,
        existing.imageUrl.replace(/^uploads[\\/]/, "")
      );
      try {
        await fs.unlink(absPath);
        logger.info(`Deleted image file for question ${questionId}`);
      } catch (err) {
        logger.warn(
          `Could not delete image file for question ${questionId}: ${err.message}`
        );
      }
    }

    // Cleanup options and answers
    await prisma.option.deleteMany({ where: { questionId } });
    await prisma.answer.deleteMany({ where: { questionId } });

    // Delete question
    await prisma.question.delete({ where: { question_id: questionId } });

    return res
      .status(HTTP_200_SUCCESS)
      .json(new ApiSuccess("Question deleted"));
  } catch (err) {
    logger.error("Delete Question Error:", err);
    return res
      .status(HTTP_500_INTERNAL_SERVER_ERROR)
      .json(new ApiError("Failed to delete question"));
  }
};

module.exports = deleteQuestion;
