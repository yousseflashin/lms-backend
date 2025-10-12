const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const listLectures = async (req, res) => {
  try {
    const {
      // Lecture filters
      lecture_id,
      chapter_id,
      title,
      publishStatus="PUBLISHED",
      min_price,
      max_price,
      created_from,
      created_to,

      // Enrollment filters
      enrollment_id,
      enrollment_user_id,
      enrollment_status,
      enrollment_order_item_id,
      enrollment_granted_from,
      enrollment_granted_to,
      enrollment_expires_from,
      enrollment_expires_to,
      enrollment_created_from,
      enrollment_created_to,

      limit = 10,
      page = 1,
      sort_by = "createdAt",   // ✅ fixed to match Prisma
      sort_order = "desc",
    } = req.query;

    const pageNumber = parseInt(page, 10);
    const pageSize = parseInt(limit, 10);

    // ---- Lecture filters ----
    const lectureFilters = {};
    if (lecture_id) lectureFilters.lecture_id = lecture_id; // Prisma expects "lecture_id" because model field is "lecture_id"
    if (publishStatus) lectureFilters.publishStatus = publishStatus; // ✅ fixed    
    
    if (chapter_id) lectureFilters.chapterId = chapter_id; // ✅ fixed
    if (title) lectureFilters.title = { contains: title, mode: "insensitive" };
    if (min_price || max_price) {
      lectureFilters.priceCents = {};
      if (min_price) lectureFilters.priceCents.gte = parseInt(min_price);
      if (max_price) lectureFilters.priceCents.lte = parseInt(max_price);
    }
    if (created_from || created_to) {
      lectureFilters.createdAt = {};
      if (created_from) lectureFilters.createdAt.gte = new Date(created_from);
      if (created_to) lectureFilters.createdAt.lte = new Date(created_to);
    }

    // ---- Enrollment filters ----
    const enrollmentFilters = {};
    if (enrollment_id) enrollmentFilters.enrollment_id = enrollment_id; // field is "enrollment_id"
    if (enrollment_user_id) enrollmentFilters.userId = enrollment_user_id; // ✅ fixed
    if (enrollment_status) enrollmentFilters.status = enrollment_status;
    if (enrollment_order_item_id) enrollmentFilters.orderItemId = enrollment_order_item_id; // ✅ fixed

    if (enrollment_granted_from || enrollment_granted_to) {
      enrollmentFilters.grantedAt = {};
      if (enrollment_granted_from)
        enrollmentFilters.grantedAt.gte = new Date(enrollment_granted_from);
      if (enrollment_granted_to)
        enrollmentFilters.grantedAt.lte = new Date(enrollment_granted_to);
    }
    if (enrollment_expires_from || enrollment_expires_to) {
      enrollmentFilters.expiresAt = {};
      if (enrollment_expires_from)
        enrollmentFilters.expiresAt.gte = new Date(enrollment_expires_from);
      if (enrollment_expires_to)
        enrollmentFilters.expiresAt.lte = new Date(enrollment_expires_to);
    }
    if (enrollment_created_from || enrollment_created_to) {
      enrollmentFilters.createdAt = {};
      if (enrollment_created_from)
        enrollmentFilters.createdAt.gte = new Date(enrollment_created_from);
      if (enrollment_created_to)
        enrollmentFilters.createdAt.lte = new Date(enrollment_created_to);
    }

    // ---- Fetch with DB-side filters, sorting, pagination ----
    const [totalItems, lectures] = await Promise.all([
      prisma.lecture.count({ where: lectureFilters }),
      prisma.lecture.findMany({
        where: lectureFilters,
        include: {
          enrollments: {
            where: Object.keys(enrollmentFilters).length
              ? enrollmentFilters
              : undefined,
            include: { user: true, orderItem: true }, // ✅ fixed relation name
          },
          Tab: true, // Include related tabs
        },
        orderBy: {
          [sort_by]: sort_order.toLowerCase(),
        },
        skip: (pageNumber - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return ApiSuccess(
      res,
      {
        data: lectures,
        pagination: {
          currentPage: pageNumber,
          totalPages: Math.ceil(totalItems / pageSize),
          totalItems,
          pageSize,
        },
      },
      "Lectures retrieved successfully.",
      HTTP_200_SUCCESS
    );
  } catch (err) {
    logger.error(`List lectures error: ${err.message}`);
    return ApiError(
      res,
      "Failed to fetch lectures.",
      HTTP_500_INTERNAL_SERVER_ERROR
    );
  }
};

module.exports = listLectures;
