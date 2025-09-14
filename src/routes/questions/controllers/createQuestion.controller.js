const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_201_CREATED,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const path = require("path");
const fs = require("fs/promises");
const { getImageFolder } = require("../../../utils/storageCreation");

const createQuestion = async (req, res) => {
  try {
    const { assessmentId, text, order, scoreValue = 1 } = req.body;

    if (!assessmentId || !text) {
      return ApiError(res, "assessmentId and text are required", HTTP_400_BAD_REQUEST);
    }

    // Parse options if provided as JSON string
    let parsedOptions = [];
    if (req.body.options) {
      try {
        parsedOptions = JSON.parse(req.body.options);
      } catch (err) {
        logger.warn("Invalid JSON for options field");
        return ApiError(res, "Invalid options format", HTTP_400_BAD_REQUEST);
      }
    }

    // Verify assessment exists
    const assessment = await prisma.assessment.findUnique({
      where: { assessment_id: assessmentId },
    });
    if (!assessment) {
      return ApiError(res, "Assessment not found", HTTP_400_BAD_REQUEST);
    }

    // Create question (without image first)
    let question = await prisma.question.create({
      data: {
        assessmentId,
        text,
        order: order ? Number(order) : null,
        scoreValue: Number(scoreValue) || 1,
        options:
          parsedOptions.length > 0
            ? {
              create: parsedOptions.map((o) => ({
                text: o.text,
                isCorrect: !!o.isCorrect,
              })),
            }
            : undefined,
      },
      include: { options: true },
    });

    // If image is uploaded
    if (req.file) {
      try {
        const { absolutePath, relativePath } = await getImageFolder("question", {
          assessmentsId: assessmentId,
          questionId: question.question_id,
        });

        const finalAbsolute = path.join(absolutePath, req.file.filename);
        const finalRelative = path.join(relativePath, req.file.filename);

        await fs.rename(req.file.path, finalAbsolute);

        question = await prisma.question.update({
          where: { question_id: question.question_id },
          data: { imageUrl: finalRelative },
          include: { options: true },
        });
      } catch (err) {
        logger.error(`Question image move error: ${err.message}`);
        // Don’t fail completely if only image move fails
      }
    }

    return ApiSuccess(res, question, "Question created successfully", HTTP_201_CREATED);
  } catch (err) {
    logger.error("Create Question Error:", err);
    return ApiError(res, "Failed to create question", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = createQuestion;
