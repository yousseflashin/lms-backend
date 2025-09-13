const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const path = require("path");
const fs = require("fs/promises");
const { getImageFolder, BASE_UPLOAD_DIR } = require("../../../utils/storageCreation");

const updateQuestion = async (req, res) => {
  try {
    const { questionId, text, order, scoreValue, options } = req.body;

    if (!questionId) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("questionId is required"));
    }

    const existing = await prisma.question.findUnique({
      where: { question_id: questionId },
      include: { options: true },
    });
    if (!existing) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("Question not found"));
    }

    let updated = await prisma.question.update({
      where: { question_id: questionId },
      data: { text, order, scoreValue },
    });

    // Handle image replacement
    if (req.file) {
      try {
        // delete old image if present
        if (existing.imageUrl) {
          const oldRelative = existing.imageUrl.replace(/^uploads[\\/]/, "");
          const oldAbs = path.join(BASE_UPLOAD_DIR, oldRelative);
          try {
            await fs.unlink(oldAbs);
          } catch (e) {
            // ignore failure to delete old file
          }
        }

        const { absolutePath, relativePath } = await getImageFolder('question', {
          assessmentsId: existing.assessmentId,
          questionId: existing.question_id,
        });

        const finalAbsolute = path.join(absolutePath, req.file.filename);
        const finalRelative = path.join(relativePath, req.file.filename);

        await fs.rename(req.file.path, finalAbsolute);

        updated = await prisma.question.update({
          where: { question_id: questionId },
          data: { imageUrl: finalRelative },
        });
      } catch (err) {
        logger.error(`Question image update error: ${err.message}`);
      }
    }

    // Handle options array
    if (options && Array.isArray(options)) {
      for (const opt of options) {
        if (opt._delete && opt.optionId) {
          await prisma.option.delete({ where: { option_id: opt.optionId } });
        } else if (opt.optionId) {
          await prisma.option.update({
            where: { option_id: opt.optionId },
            data: { text: opt.text, isCorrect: opt.isCorrect },
          });
        } else {
          await prisma.option.create({
            data: {
              questionId,
              text: opt.text,
              isCorrect: !!opt.isCorrect,
            },
          });
        }
      }
    }

    const fresh = await prisma.question.findUnique({
      where: { question_id: questionId },
      include: { options: true },
    });

    return res
      .status(HTTP_200_SUCCESS)
      .json(new ApiSuccess("Question updated", fresh));
  } catch (err) {
    logger.error("Update Question Error:", err);
    return res
      .status(HTTP_500_INTERNAL_SERVER_ERROR)
      .json(new ApiError("Failed to update question"));
  }
};

module.exports = updateQuestion;
