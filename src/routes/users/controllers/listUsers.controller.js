// controllers/user/listUsersController.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");


const listUsersController = async (req, res) => {
  try {
    const {
      role,
      isActive,
      email,
      firstName,
      lastName,
      phone,
      createdFrom,
      createdTo,
      courseId, // ✅ New filter: filter by course
    } = req.query;

    const where = {};

    if (role) where.role = role;
    // Only filter by isActive if explicitly provided, otherwise default to active users only
    if (typeof isActive !== "undefined") {
      where.isActive = isActive === "true";
    } else {
      // Default: only show active users (exclude deactivated users)
      where.isActive = true;
    }
    if (email) where.email = { contains: email, mode: "insensitive" };
    if (firstName) where.firstName = { contains: firstName, mode: "insensitive" };
    if (lastName) where.lastName = { contains: lastName, mode: "insensitive" };
    if (phone) {
      where.OR = [
        { studentPhone: { contains: phone } },
        { parentPhone: { contains: phone } },
      ];
    }
    if (createdFrom || createdTo) {
      where.createdAt = {};
      if (createdFrom) where.createdAt.gte = new Date(createdFrom);
      if (createdTo) where.createdAt.lte = new Date(createdTo);
    }

    // ✅ Filter by course: Check if user's Year belongs to the course
    if (courseId) {
      where.Year = {
        courseId: courseId,
      };
    }

    const users = await prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        courses: true,
        messagesSent: true,
        messagesRecv: true,
        Year: {
          include: {
            course: true,
          },
        },
        cart: {
          include: {
            items: true,
          },
        },
        orders: {
          include: {
            orderItems: {
              include: {
                enrollments: {
                  include: {
                    lecture: {
                      include: {
                        chapter: {
                          include: {
                            year: {
                              include: {
                                course: true,
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            transaction: true,
          },
        },
        enrollments: {
          include: {
            lecture: {
              include: {
                chapter: {
                  include: {
                    year: {
                      include: {
                        course: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        notifications: true,
      },
    });

    return ApiSuccess(res, { users }, "Users fetched successfully.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`List users error: ${error.message}`);
    return ApiError(res, "Failed to fetch users.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = listUsersController;
