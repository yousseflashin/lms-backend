// controllers/subtabs/updateSubtab.js
const path = require("path");
const fs = require("fs/promises");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const redisClient = require("../../../configs/redis");
const { sendVideoJob } = require("../../../service/videoProcessing/kafkaClient");
const {
  sanitizeName,
  getVideoRawFolder,
  getVideoHlsFolder,
  getAttachmentFolder,
} = require("../../../utils/storageCreation");
const { generateVideoFilename } = require("../../../utils/fileNamingUtils");
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");

const updateSubtab = async (req, res) => {
  try {
    const { subtabId } = req.params;
    const { text, title } = req.body; 
    const userId = req.user.user_id;

    // --- Fetch Subtab with nested data ---
    const subtab = await prisma.subtab.findUnique({
      where: { subtab_id: subtabId },
      include: {
        Tab: {
          include: {
            lecture: {
              include: {
                chapter: {
                  include: {
                    year: { include: { course: true } },
                  },
                },
              },
            },
          },
        },
        attachments: true,
      },
    });

    if (!subtab) {
      return ApiError(res, "Subtab not found.", HTTP_400_BAD_REQUEST);
    }

    let videoUrl = subtab.videoUrl;

    // --- Handle Video from Redis ---
    const redisKey = `pendingUpload:${userId}:${subtabId}`;
    const uploadDataRaw = await redisClient.get(redisKey);

    if (uploadDataRaw) {
      try {
        const { tempFilePath, originalName } = JSON.parse(uploadDataRaw);
        const stat = await fs.stat(tempFilePath).catch(() => null);

        if (stat) {
          const lecture = subtab.Tab.lecture;
          const yearTitle = sanitizeName(lecture.chapter.year.title);
          const courseTitle = sanitizeName(lecture.chapter.year.course.title);
          const lectureTitle = sanitizeName(lecture.title);
          const tabTitle = sanitizeName(subtab.Tab.title);
          const subTabTitle = sanitizeName(subtab.title);

          const destFolder = await getVideoRawFolder({
            yearTitle,
            courseTitle,
            lectureTitle,
            lectureId: lecture.lecture_id,
            tabTitle,
            subTabTitle,
          });

          const masterURL = await getVideoHlsFolder({
            yearTitle,
            courseTitle,
            lectureTitle,
            lectureId: lecture.lecture_id,
            tabTitle,
            subTabTitle,
          });

          const newName = generateVideoFilename(originalName, "raw");
          const destPath = path.join(destFolder.absolutePath, newName);

          await fs.rename(tempFilePath, destPath);
          videoUrl = path.join(masterURL.relativePath, "master.m3u8");

          // Send job to Kafka
          await sendVideoJob({
            type: "video",
            path: destPath,
            yearTitle,
            courseTitle,
            lectureTitle,
            lectureId: lecture.lecture_id,
            tabTitle,
            subTabTitle,
            subtabId, // ✅ Add subtabId for the consumer to update the correct subtab
            quality: "raw",
            date: new Date(),
            filename: newName,
          });

          await redisClient.del(redisKey);
        }
      } catch (e) {
        logger.warn(`Video processing failed for subtab ${subtabId}: ${e.message}`);
      }
    }

    // --- Handle Attachments (Multer) ---
    const newAttachments = [];
    if (req.files?.attachments?.length) {
      const lecture = subtab.Tab.lecture;
      const yearTitle = sanitizeName(lecture.chapter.year.title);
      const courseTitle = sanitizeName(lecture.chapter.year.course.title);
      const lectureTitle = sanitizeName(lecture.title);
      const tabTitle = sanitizeName(subtab.Tab.title);
      const subTabTitle = sanitizeName(subtab.title);

      for (const file of req.files.attachments) {
        let type = "OTHER"; // default
        if (file.mimetype.includes("pdf")) type = "PDF";
        else if (file.mimetype.includes("ppt") || file.mimetype.includes("presentation"))
          type = "SLIDE";

        const folder = await getAttachmentFolder(
          type.toLowerCase(), // → pdf | slides | other
          { yearTitle, courseTitle, lectureTitle, lectureId: lecture.lecture_id, tabTitle, subTabTitle }
        );

        const destPath = path.join(folder.absolutePath, file.originalname);
        await fs.rename(file.path, destPath);

        newAttachments.push({
          type,
          title: file.originalname,
          fileUrl: path.join(folder.relativePath, file.originalname),
          fileSize: file.size,
        });
      }
    }

    // --- Update Subtab ---
    const updated = await prisma.subtab.update({
      where: { subtab_id: subtabId },
      data: {
        text: text ?? subtab.text,
        title: title ?? subtab.title, 
        videoUrl,
        updatedAt: new Date(),
        ...(newAttachments.length && {
          attachments: {
            deleteMany: {}, 
            create: newAttachments,
          },
        }),
      },
      include: { attachments: true },
    });

    return ApiSuccess(res, updated, "Subtab updated successfully.", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error(`Update Subtab Error: ${err.message}`);
    return ApiError(res, "Failed to update subtab.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = updateSubtab;
