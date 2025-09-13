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
const { getImageFolder } = require("../../../utils/storageCreation"); // <- uses updated getImageFolder

const createQuestion = async (req, res) => {
  try {
    const { assessmentId, text, order, scoreValue = 1, options } = req.body;
    if (!assessmentId || !text) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("assessmentId and text are required"));
    }

    // verify assessment exists
    const assessment = await prisma.assessment.findUnique({ where: { assessment_id: assessmentId } });
    if (!assessment) {
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("Assessment not found"));
    }

    // create question first (no image yet)
    let question = await prisma.question.create({
      data: {
        assessmentId,
        text,
        order,
        scoreValue,
        options: options && Array.isArray(options) ? {
          create: options.map((o) => ({ text: o.text, isCorrect: !!o.isCorrect })),
        } : undefined,
      },
      include: { options: true },
    });

    // If file uploaded, move it into the question image folder and update the question.imageUrl
    if (req.file) {
      try {
        // note: getImageFolder accepts params object now
        const { absolutePath, relativePath } = await getImageFolder('question', {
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
        // don't fail the whole request for move error; question is already created
      }
    }

    return res
      .status(HTTP_201_CREATED)
      .json(new ApiSuccess("Question created", question));
  } catch (err) {
    logger.error("Create Question Error:", err);
    return res
      .status(HTTP_500_INTERNAL_SERVER_ERROR)
      .json(new ApiError("Failed to create question"));
  }
};

module.exports = createQuestion;
