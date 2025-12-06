const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_400_BAD_REQUEST,
  HTTP_403_FORBIDDEN,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const adminChangeUserYear = async (req, res) => {
  try {
    const { user_id, email, username, newYearId } = req.body;
    const adminId = req.user.user_id;

    // Validate that at least one identifier is provided
    if (!user_id && !email && !username) {
      return ApiError(
        res,
        "User identifier (user_id, email, or username) is required.",
        HTTP_400_BAD_REQUEST
      );
    }

    if (!newYearId) {
      return ApiError(res, "New year ID is required.", HTTP_400_BAD_REQUEST);
    }

    // Find the target user
    let targetUser;
    if (user_id) {
      targetUser = await prisma.user.findUnique({
        where: { user_id },
        select: {
          user_id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          Year_id: true,
          year: {
            select: {
              year_id: true,
              title: true,
              course: {
                select: {
                  title: true
                }
              }
            }
          }
        }
      });
    } else if (email) {
      targetUser = await prisma.user.findUnique({
        where: { email },
        select: {
          user_id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          Year_id: true,
          year: {
            select: {
              year_id: true,
              title: true,
              course: {
                select: {
                  title: true
                }
              }
            }
          }
        }
      });
    } else if (username) {
      targetUser = await prisma.user.findUnique({
        where: { username },
        select: {
          user_id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          Year_id: true,
          year: {
            select: {
              year_id: true,
              title: true,
              course: {
                select: {
                  title: true
                }
              }
            }
          }
        }
      });
    }

    if (!targetUser) {
      return ApiError(res, "User not found.", HTTP_404_NOT_FOUND);
    }

    // Prevent admin from changing their own year (optional, but good practice)
    if (targetUser.user_id === adminId) {
      return ApiError(
        res,
        "Cannot change your own year assignment.",
        HTTP_403_FORBIDDEN
      );
    }

    // Verify the new year exists
    const newYear = await prisma.year.findUnique({
      where: { year_id: newYearId },
      select: {
        year_id: true,
        title: true,
        grade: true,
        course: {
          select: {
            title: true
          }
        }
      }
    });

    if (!newYear) {
      return ApiError(res, "New year not found.", HTTP_404_NOT_FOUND);
    }

    // Check if user is already in this year
    if (targetUser.Year_id === newYearId) {
      return ApiError(
        res,
        "User is already assigned to this year.",
        HTTP_400_BAD_REQUEST
      );
    }

    // Update the user's year
    const updatedUser = await prisma.user.update({
      where: { user_id: targetUser.user_id },
      data: {
        Year_id: newYearId,
        gradeLevel: newYear.grade, // Update grade level to match new year
      },
      select: {
        user_id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        Year_id: true,
        gradeLevel: true,
        year: {
          select: {
            year_id: true,
            title: true,
            course: {
              select: {
                title: true
              }
            }
          }
        }
      }
    });

    logger.info(
      `Admin ${adminId} changed user ${targetUser.user_id} year from ${targetUser.Year_id} to ${newYearId}`
    );

    return ApiSuccess(
      res,
      {
        user: updatedUser,
        previousYear: targetUser.year,
        newYear: newYear
      },
      "User year updated successfully.",
      HTTP_200_SUCCESS
    );

  } catch (error) {
    logger.error(`Admin change user year error: ${error.message}`);
    return ApiError(res, "Failed to update user year.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = adminChangeUserYear;