const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_400_BAD_REQUEST,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const listEnrollments = async (req, res) => {
  try {
    const {
      id,
      lectureId,
      status,
      created_from,
      created_to,
      granted_from,
      granted_to,
      expires_from,
      expires_to,
      limit = 10,
      page = 1,
      sort_by = "createdAt",
      sort_order = "desc",
    } = req.query;

    const pageNumber = parseInt(page, 10);
    const pageSize = parseInt(limit, 10);
    const userId = req.user.id;
    // ---- Special case: check single enrollment ----
    if (userId && lectureId) {
      const enrollment = await prisma.enrollment.findUnique({
        where: {
          userId_lectureId: { userId, lectureId },
        },
        include: {
          user: true,
          lecture: true,
          orderItem: true,
        },
      });

      if (!enrollment) {
      return ApiSuccess(res,{} ,"No enrollments found.", HTTP_200_SUCCESS);
      }

      return ApiSuccess(
        res,
        enrollment,
        "Enrollment retrieved successfully.",
        HTTP_200_SUCCESS
      );
    }

    // ---- FILTERS ----
    const filters = {};
    if (id) filters.id = id;
    if (userId) filters.userId = userId;
    if (lectureId) filters.lectureId = lectureId;
    if (status) filters.status = status;

    // createdAt filter
    if (created_from || created_to) {
      filters.createdAt = {};
      if (created_from) {
        const fromDate = new Date(created_from);
        if (isNaN(fromDate)) {
          return ApiError(res, "Invalid created_from date", HTTP_400_BAD_REQUEST);
        }
        filters.createdAt.gte = fromDate;
      }
      if (created_to) {
        const toDate = new Date(created_to);
        if (isNaN(toDate)) {
          return ApiError(res, "Invalid created_to date", HTTP_400_BAD_REQUEST);
        }
        filters.createdAt.lte = toDate;
      }
    }

    // grantedAt filter
    if (granted_from || granted_to) {
      filters.grantedAt = {};
      if (granted_from) {
        const fromDate = new Date(granted_from);
        if (isNaN(fromDate)) {
          return ApiError(res, "Invalid granted_from date", HTTP_400_BAD_REQUEST);
        }
        filters.grantedAt.gte = fromDate;
      }
      if (granted_to) {
        const toDate = new Date(granted_to);
        if (isNaN(toDate)) {
          return ApiError(res, "Invalid granted_to date", HTTP_400_BAD_REQUEST);
        }
        filters.grantedAt.lte = toDate;
      }
    }

    // expiresAt filter
    if (expires_from || expires_to) {
      filters.expiresAt = {};
      if (expires_from) {
        const fromDate = new Date(expires_from);
        if (isNaN(fromDate)) {
          return ApiError(res, "Invalid expires_from date", HTTP_400_BAD_REQUEST);
        }
        filters.expiresAt.gte = fromDate;
      }
      if (expires_to) {
        const toDate = new Date(expires_to);
        if (isNaN(toDate)) {
          return ApiError(res, "Invalid expires_to date", HTTP_400_BAD_REQUEST);
        }
        filters.expiresAt.lte = toDate;
      }
    }

    // ---- FETCH ----
    let enrollments = await prisma.enrollment.findMany({
      where: filters,
      include: {
        user: true,
        lecture: true,
      },
    });

    if (!enrollments.length) {
      return ApiSuccess(res,{} ,"No enrollments found.", HTTP_200_SUCCESS);
    }

    // ---- SORTING ----
    if (["createdAt", "grantedAt", "expiresAt", "status"].includes(sort_by)) {
      enrollments.sort((a, b) => {
        if (sort_order.toLowerCase() === "asc") {
          return a[sort_by] > b[sort_by] ? 1 : -1;
        } else {
          return a[sort_by] < b[sort_by] ? 1 : -1;
        }
      });
    }

    // ---- PAGINATION ----
    const totalItems = enrollments.length;
    const totalPages = Math.ceil(totalItems / pageSize);
    const paginated = enrollments.slice(
      (pageNumber - 1) * pageSize,
      pageNumber * pageSize
    );

    return ApiSuccess(
      res,
      {
        data: paginated,
        pagination: {
          currentPage: pageNumber,
          totalPages,
          totalItems,
          pageSize,
        },
      },
      "Enrollments retrieved successfully.",
      HTTP_200_SUCCESS
    );
  } catch (err) {
    logger.error(`List enrollments error: ${err.message}`);
    return ApiError(
      res,
      "Failed to fetch enrollments.",
      HTTP_500_INTERNAL_SERVER_ERROR
    );
  }
};

module.exports = listEnrollments;
