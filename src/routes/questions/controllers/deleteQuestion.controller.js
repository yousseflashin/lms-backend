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
    const { questionId } = req.params;

    if (!questionId) {
      return ApiError(res, "questionId is required", HTTP_400_BAD_REQUEST);
    }

    const existing = await prisma.question.findUnique({
      where: { question_id: questionId },
    });

    if (!existing) {
      return ApiError(res, "Question not found", HTTP_400_BAD_REQUEST);
    }

    // Delete image file if it exists
    if (existing.coverPhoto) {
      const oldPath = path.join(process.cwd(), existing.coverPhoto);
      fs.unlink(oldPath).catch(() => { });
    }

    // Cleanup options and answers
    await prisma.option.deleteMany({ where: { questionId } });
    await prisma.answer.deleteMany({ where: { questionId } });

    // Delete question
    await prisma.question.delete({ where: { question_id: questionId } });

    return ApiSuccess(res, {}, "Question deleted", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error("Delete Question Error:", err);
    return ApiError(res, "Failed to delete question", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = deleteQuestion;
