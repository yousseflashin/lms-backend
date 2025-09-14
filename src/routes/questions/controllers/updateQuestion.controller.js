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
const { getImageFolder } = require("../../../utils/storageCreation");

const updateQuestion = async (req, res) => {
  try {
    const { questionId } = req.params;
    const { text, order, scoreValue } = req.body;

    if (!questionId) {
      return ApiError(res, "questionId is required", HTTP_400_BAD_REQUEST);
    }

    const existing = await prisma.question.findUnique({
      where: { question_id: questionId },
      include: { options: true },
    });
    if (!existing) {
      return ApiError(res, "Question not found", HTTP_400_BAD_REQUEST);
    }

    // Build update data dynamically
    let updateData = {};
    if (text !== undefined && text !== "") updateData.text = text;
    if (order !== undefined && order !== "") updateData.order = Number(order);
    if (scoreValue !== undefined && scoreValue !== "")
      updateData.scoreValue = Number(scoreValue);

    let updated = await prisma.question.update({
      where: { question_id: questionId },
      data: updateData,
    });

    // Handle image replacement
    if (req.file) {
      try {
        if (existing.imageUrl) {
          const oldPath = path.join(process.cwd(), existing.imageUrl);
          fs.unlink(oldPath).catch(() => { });
        }

        const { absolutePath, relativePath } = await getImageFolder("question", {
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

    // Handle options JSON string
    let parsedOptions = [];
    if (req.body.options) {
      try {
        parsedOptions = JSON.parse(req.body.options);
      } catch (err) {
        logger.warn("Invalid JSON in options field");
      }
    }

    if (parsedOptions && Array.isArray(parsedOptions)) {
      for (const opt of parsedOptions) {
        if (opt._delete && opt.optionId) {
          await prisma.option.delete({ where: { option_id: opt.optionId } });
        } else if (opt.optionId) {
          let optionUpdate = {};
          if (opt.text !== undefined && opt.text !== "") optionUpdate.text = opt.text;
          if (opt.isCorrect !== undefined) optionUpdate.isCorrect = !!opt.isCorrect;

          if (Object.keys(optionUpdate).length > 0) {
            await prisma.option.update({
              where: { option_id: opt.optionId },
              data: optionUpdate,
            });
          }
        } else {
          if (opt.text) {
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
    }

    const fresh = await prisma.question.findUnique({
      where: { question_id: questionId },
      include: { options: true },
    });

    return ApiSuccess(res, fresh, "Question updated", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error("Update Question Error:", err);
    return ApiError(res, "Failed to update question", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = updateQuestion;
