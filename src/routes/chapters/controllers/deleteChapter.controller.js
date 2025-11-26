const path = require("path");
const fs = require("fs/promises");
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_204_NO_CONTENT,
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
    const videoDir = path.dirname(videoUrl);
    const fullPath = path.join(process.cwd(), videoDir);
    await fs.rm(fullPath, { recursive: true, force: true });
    logger.info(`Deleted video directory: ${videoDir}`);
  } catch (err) {
    logger.warn(`Failed to delete video directory ${videoUrl}: ${err.message}`);
  }
};

const deleteChapter = async (req, res) => {
  try {
    const { id } = req.params;

    // Fetch chapter with all related data including lectures and their nested content
    const chapter = await prisma.chapter.findUnique({
      where: { chapter_id: id },
      include: {
        lectures: {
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
        }
      }
    });

    if (!chapter) {
      return ApiError(res, "Chapter not found.", HTTP_404_NOT_FOUND);
    }

    // Collect all files to delete
    const filesToDelete = [];
    const videoDirsToDelete = [];

    // 1. Delete chapter cover photo
    if (chapter.coverPhoto) {
      filesToDelete.push(chapter.coverPhoto);
    }

    // 2. Delete all lecture-related files
    for (const lecture of chapter.lectures) {
      // Delete lecture cover photo
      if (lecture.coverPhoto) {
        filesToDelete.push(lecture.coverPhoto);
      }

      // Delete all tab/subtab related files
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

      // Delete chat room message attachments
      if (lecture.ChatRoom) {
        for (const message of lecture.ChatRoom.messages) {
          if (message.attachments && Array.isArray(message.attachments)) {
            filesToDelete.push(...message.attachments);
          }
        }
      }
    }

    // Delete the chapter from database (cascade will handle all relations)
    await prisma.chapter.delete({
      where: { chapter_id: id },
    });

    // Then delete all files
    const deletePromises = [
      ...filesToDelete.map(deleteFile),
      ...videoDirsToDelete.map(deleteVideoDirectory)
    ];

    await Promise.allSettled(deletePromises);

    logger.info(`Chapter ${id} and all associated files deleted successfully`);
    return ApiSuccess(res, null, "Chapter deleted successfully.", HTTP_204_NO_CONTENT);
  } catch (error) {
    logger.error(`Delete Chapter error: ${error.message}`);
    return ApiError(res, "Failed to delete chapter.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = deleteChapter;
