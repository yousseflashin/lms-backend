const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

// Helper to check non-empty values
const isNonEmpty = (value) =>
  value !== undefined && value !== null && !(typeof value === "string" && value.trim() === "");

const updateLecture = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, durationSec, priceCents, purchasable, attachments } = req.body;

    // Build update data dynamically
    let updateData = {
      ...(isNonEmpty(title) && { title }),
      ...(isNonEmpty(description) && { description }),
      ...(isNonEmpty(durationSec) && { durationSec }),
      ...(isNonEmpty(priceCents) && { priceCents }),
      ...(typeof purchasable === "boolean" ? { purchasable } : {}), // allow boolean false
    };

    // Handle attachments if provided
    if (Array.isArray(attachments) && attachments.length > 0) {
      updateData.attachments = {
        deleteMany: {}, // remove existing attachments
        create: attachments.map((att) => ({
          type: att.type,
          title: att.title,
          fileUrl: att.fileUrl,
          fileSize: att.fileSize,
          metadata: att.metadata,
        })),
      };
    }

    // If no fields to update, return early
    if (Object.keys(updateData).length === 0) {
      const lecture = await prisma.lecture.findUnique({ where: { id }, include: { attachments: true } });
      return ApiSuccess(res, lecture, "No changes provided.", HTTP_200_SUCCESS);
    }

    // Update lecture
    const updatedLecture = await prisma.lecture.update({
      where: { id },
      data: updateData,
      include: { attachments: true },
    });

    return ApiSuccess(res, updatedLecture, "Lecture updated successfully.", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error(`Update lecture error: ${err.message}`);
    return ApiError(res, "Failed to update lecture.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = updateLecture;
