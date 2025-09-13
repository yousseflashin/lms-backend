const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_400_BAD_REQUEST,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const listEnrollments = async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const {
      enrollment_id,
      lecture_id,
      status,
      created_from,
      created_to,
      granted_from,
      granted_to,
      expires_from,
      expires_to,
      limit = 10,
      page = 1,
      sort_by = "created_at",
      sort_order = "desc",
    } = req.query;

    const pageNumber = parseInt(page, 10);
    const pageSize = parseInt(limit, 10);

    // ---- Special case: check single enrollment ----
    if (user_id && lecture_id) {
      const enrollment = await prisma.enrollment.findUnique({
        where: {
          user_id_lecture_id: { user_id, lecture_id },
        },
        include: {
          user: true,
          lecture: true,
          order_item: true,
        },
      });

      if (!enrollment) {
        return ApiSuccess(res, {}, "No enrollments found.", HTTP_200_SUCCESS);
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
    if (enrollment_id) filters.enrollment_id = Number(enrollment_id);
    if (user_id) filters.user_id = user_id;
    if (lecture_id) filters.lecture_id = Number(lecture_id);
    if (status) filters.status = status;

    // created_at filter
    if (created_from || created_to) {
      filters.created_at = {};
      if (created_from) {
        const fromDate = new Date(created_from);
        if (isNaN(fromDate)) {
          return ApiError(res, "Invalid created_from date", HTTP_400_BAD_REQUEST);
        }
        filters.created_at.gte = fromDate;
      }
      if (created_to) {
        const toDate = new Date(created_to);
        if (isNaN(toDate)) {
          return ApiError(res, "Invalid created_to date", HTTP_400_BAD_REQUEST);
        }
        filters.created_at.lte = toDate;
      }
    }

    // granted_at filter
    if (granted_from || granted_to) {
      filters.granted_at = {};
      if (granted_from) {
        const fromDate = new Date(granted_from);
        if (isNaN(fromDate)) {
          return ApiError(res, "Invalid granted_from date", HTTP_400_BAD_REQUEST);
        }
        filters.granted_at.gte = fromDate;
      }
      if (granted_to) {
        const toDate = new Date(granted_to);
        if (isNaN(toDate)) {
          return ApiError(res, "Invalid granted_to date", HTTP_400_BAD_REQUEST);
        }
        filters.granted_at.lte = toDate;
      }
    }

    // expires_at filter
    if (expires_from || expires_to) {
      filters.expires_at = {};
      if (expires_from) {
        const fromDate = new Date(expires_from);
        if (isNaN(fromDate)) {
          return ApiError(res, "Invalid expires_from date", HTTP_400_BAD_REQUEST);
        }
        filters.expires_at.gte = fromDate;
      }
      if (expires_to) {
        const toDate = new Date(expires_to);
        if (isNaN(toDate)) {
          return ApiError(res, "Invalid expires_to date", HTTP_400_BAD_REQUEST);
        }
        filters.expires_at.lte = toDate;
      }
    }

    // ---- FETCH (with DB-side pagination + sorting) ----
    const [totalItems, enrollments] = await Promise.all([
      prisma.enrollment.count({ where: filters }),
      prisma.enrollment.findMany({
        where: filters,
        include: {
          user: true,
          lecture: true,
        },
        orderBy: {
          [sort_by]: sort_order.toLowerCase(),
        },
        skip: (pageNumber - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    if (!enrollments.length) {
      return ApiSuccess(res, { data: [], pagination: { totalItems: 0 } }, "No enrollments found.", HTTP_200_SUCCESS);
    }

    const totalPages = Math.ceil(totalItems / pageSize);

    return ApiSuccess(
      res,
      {
        data: enrollments,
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
