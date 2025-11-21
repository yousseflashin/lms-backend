const path = require("path");
const fs = require("fs/promises");
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_404_NOT_FOUND,
  HTTP_400_BAD_REQUEST,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const { getImageFolder } = require("../../../utils/storageCreation");

// Helper to check non-empty values
const isNonEmpty = (value) =>
  value !== undefined && value !== null && !(typeof value === "string" && value.trim() === "");

const updateLecture = async (req, res) => {
  try {
    const lecture_id = req.params.id;
    const { title, description, durationSec, priceCents, purchasable, removeCover, publishStatus } =
      req.body;

    const lecture = await prisma.lecture.findUnique({
      where: { lecture_id },
      include: { Tab: true },
    });

    if (!lecture) {
      return ApiError(res, "Lecture not found.", HTTP_404_NOT_FOUND);
    }

    // ✅ If trying to publish, check all tabs are ready
    if (publishStatus === "PUBLISHED") {
      const allTabsReady = lecture.Tab && lecture.Tab.length > 0 && lecture.Tab.every((tab) => tab.readyStatus);
      if (!allTabsReady) {
        return ApiError(
          res,
          "Cannot publish lecture. All tabs must have readyStatus = true before publishing.",
          HTTP_400_BAD_REQUEST
        );
      }
    }

    // Build update data dynamically
    let updateData = {
      ...(isNonEmpty(title) && { title }),
      ...(isNonEmpty(description) && { description }),
      ...(isNonEmpty(durationSec) && { durationSec: parseInt(durationSec, 10) }),
      ...(isNonEmpty(priceCents) && { priceCents: parseInt(priceCents, 10) }),
      ...(isNonEmpty(publishStatus) && { publishStatus }),
    };

    // ✅ Handle cover image update/removal
    if (req.file) {
      try {
        const lectureTitleSanitized = (updateData.title || lecture.title).replace(/[^a-z0-9]/gi, "_");

        const { absolutePath, relativePath } = await getImageFolder("lectureCover", {
          lectureTitle: lectureTitleSanitized,
          lectureId: lecture.lecture_id,
        });

        const finalAbsolute = path.join(absolutePath, req.file.filename);
        const finalRelative = path.join(relativePath, req.file.filename);

        await fs.rename(req.file.path, finalAbsolute);

        // Delete old cover if exists
        if (lecture.coverPhoto) {
          const oldPath = path.join(process.cwd(), lecture.coverPhoto);
          fs.unlink(oldPath).catch(() => {});
        }

        updateData.coverPhoto = finalRelative;
      } catch (err) {
        logger.error(`Cover move error for lecture ${lecture.lecture_id}: ${err.message}`);
      }
    } else if (removeCover === "true" || removeCover === true) {
      if (lecture.coverPhoto) {
        const oldPath = path.join(process.cwd(), lecture.coverPhoto);
        fs.unlink(oldPath).catch(() => {});
      }
      updateData.coverPhoto = null;
    }

    // ✅ Update lecture
    const updatedLecture = await prisma.lecture.update({
      where: { lecture_id },
      data: updateData,
    });

    return ApiSuccess(res, updatedLecture, "Lecture updated successfully.", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error(`Update lecture error: ${err.message}`);
    return ApiError(res, "Failed to update lecture.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = updateLecture;
