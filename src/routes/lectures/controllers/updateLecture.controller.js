const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const updateLecture = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      durationSec,
      priceCents,
      purchasable,
      attachments
    } = req.body;

    const lecture = await prisma.lecture.update({
      where: { id },
      data: {
        title,
        description,
        durationSec,
        priceCents,
        purchasable,
        attachments: attachments?.length
          ? {
              deleteMany: {},
              create: attachments.map(att => ({
                type: att.type,
                title: att.title,
                fileUrl: att.fileUrl,
                fileSize: att.fileSize,
                metadata: att.metadata
              }))
            }
          : undefined
      },
      include: { attachments: true },
    });

    return ApiSuccess(res, lecture, "Lecture updated successfully.", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error(`Update lecture error: ${err.message}`);
    return ApiError(res, "Failed to update lecture.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = updateLecture;
