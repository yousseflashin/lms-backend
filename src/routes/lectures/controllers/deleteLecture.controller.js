const path = require("path");
const fs = require("fs/promises");
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

/**
 * Helper function to safely delete a file
 */
const deleteFile = async (filePath) => {
  if (!filePath) return;
  try {
    const fullPath = path.join(process.cwd(), filePath);
    await fs.unlink(fullPath);
    logger.info(`Deleted file: ${filePath}`);
  } catch (err) {
    logger.warn(`Failed to delete file ${filePath}: ${err.message}`);
  }
};

/**
 * Helper function to delete video directory (HLS segments)
 */
const deleteVideoDirectory = async (videoUrl) => {
  if (!videoUrl) return;
  try {
    // Extract directory from video URL (e.g., uploads/videos/xxx/playlist.m3u8 -> uploads/videos/xxx)
    const videoDir = path.dirname(videoUrl);
    const fullPath = path.join(process.cwd(), videoDir);
    await fs.rm(fullPath, { recursive: true, force: true });
    logger.info(`Deleted video directory: ${videoDir}`);
  } catch (err) {
    logger.warn(`Failed to delete video directory ${videoUrl}: ${err.message}`);
  }
};

const deleteLecture = async (req, res) => {
  try {
    const { id } = req.params;

    // Fetch lecture with all related data
    const lecture = await prisma.lecture.findUnique({
      where: { lecture_id: id },
      include: {
        Tab: {
          include: {
            subtabs: {
              include: {
                attachments: true,
                assessments: {
                  include: {
                    questions: {
                      include: {
                        options: true
                      }
                    }
                  }
                }
              }
            },
            assessments: {
              include: {
                questions: {
                  include: {
                    options: true
                  }
                }
              }
            }
          }
        },
        ChatRoom: {
          include: {
            messages: true
          }
        }
      }
    });

    if (!lecture) {
      return ApiError(res, "Lecture not found.", HTTP_404_NOT_FOUND);
    }

    // Collect all files to delete
    const filesToDelete = [];
    const videoDirsToDelete = [];

    // 1. Delete lecture cover photo
    if (lecture.coverPhoto) {
      filesToDelete.push(lecture.coverPhoto);
    }

    // 2. Delete all tab/subtab related files
    for (const tab of lecture.Tab) {
      // Delete subtab videos and attachments
      for (const subtab of tab.subtabs) {
        // Delete subtab video and its directory
        if (subtab.videoUrl) {
          videoDirsToDelete.push(subtab.videoUrl);
        }

        // Delete attachments
        for (const attachment of subtab.attachments) {
          if (attachment.fileUrl) {
            filesToDelete.push(attachment.fileUrl);
          }
        }

        // Delete assessment solution videos for subtabs
        for (const assessment of subtab.assessments) {
          if (assessment.solutionVideoUrl) {
            videoDirsToDelete.push(assessment.solutionVideoUrl);
          }

          // Delete question/option images
          for (const question of assessment.questions) {
            if (question.imageUrl) {
              filesToDelete.push(question.imageUrl);
            }
            for (const option of question.options) {
              if (option.imageUrl) {
                filesToDelete.push(option.imageUrl);
              }
            }
          }
        }
      }

      // Delete tab-level assessments
      for (const assessment of tab.assessments) {
        if (assessment.solutionVideoUrl) {
          videoDirsToDelete.push(assessment.solutionVideoUrl);
        }

        // Delete question/option images
        for (const question of assessment.questions) {
          if (question.imageUrl) {
            filesToDelete.push(question.imageUrl);
          }
          for (const option of question.options) {
            if (option.imageUrl) {
              filesToDelete.push(option.imageUrl);
            }
          }
        }
      }
    }

    // 3. Delete chat room message attachments
    if (lecture.ChatRoom) {
      for (const message of lecture.ChatRoom.messages) {
        if (message.attachments && Array.isArray(message.attachments)) {
          filesToDelete.push(...message.attachments);
        }
      }
    }

    // Delete the lecture from database first (cascade will handle relations)
    await prisma.lecture.delete({ where: { lecture_id: id } });

    // Then delete all files (do this after DB deletion to ensure consistency)
    const deletePromises = [
      ...filesToDelete.map(deleteFile),
      ...videoDirsToDelete.map(deleteVideoDirectory)
    ];

    await Promise.allSettled(deletePromises);

    logger.info(`Lecture ${id} and all associated files deleted successfully`);
    return ApiSuccess(res, null, "Lecture deleted successfully.", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error(`Delete lecture error: ${err.message}`);
    return ApiError(res, "Failed to delete lecture.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = deleteLecture;
