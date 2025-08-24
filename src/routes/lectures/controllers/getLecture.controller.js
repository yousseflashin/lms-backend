const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_400_BAD_REQUEST,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const listLectures = async (req, res) => {
  try {
    const {
      // Lecture filters
      id,
      chapterId,
      title,
      purchasable,
      min_price,
      max_price,
      created_from,
      created_to,

      // Enrollment filters
      enrollmentId,
      enrollmentUserId,
      enrollmentStatus,
      enrollmentOrderItemId,
      enrollmentGrantedFrom,
      enrollmentGrantedTo,
      enrollmentExpiresFrom,
      enrollmentExpiresTo,
      enrollmentCreatedFrom,
      enrollmentCreatedTo,

      limit = 10,
      page = 1,
      sort_by = "createdAt",
      sort_order = "desc",
    } = req.query;

    const pageNumber = parseInt(page, 10);
    const pageSize = parseInt(limit, 10);

    // ---- Lecture filters ----
    const lectureFilters = {};
    if (id) lectureFilters.id = id;
    if (chapterId) lectureFilters.chapterId = chapterId;
    if (title) lectureFilters.title = { contains: title, mode: "insensitive" };
    if (typeof purchasable !== "undefined") lectureFilters.purchasable = purchasable === "true";
    if (created_from || created_to) {
      lectureFilters.createdAt = {};
      if (created_from) lectureFilters.createdAt.gte = new Date(created_from);
      if (created_to) lectureFilters.createdAt.lte = new Date(created_to);
    }

    // ---- Enrollment filters ----
    const enrollmentFilters = {};
    if (enrollmentId) enrollmentFilters.id = enrollmentId;
    if (enrollmentUserId) enrollmentFilters.userId = enrollmentUserId;
    if (enrollmentStatus) enrollmentFilters.status = enrollmentStatus;
    if (enrollmentOrderItemId) enrollmentFilters.orderItemId = enrollmentOrderItemId;
    if (enrollmentGrantedFrom || enrollmentGrantedTo) {
      enrollmentFilters.grantedAt = {};
      if (enrollmentGrantedFrom) enrollmentFilters.grantedAt.gte = new Date(enrollmentGrantedFrom);
      if (enrollmentGrantedTo) enrollmentFilters.grantedAt.lte = new Date(enrollmentGrantedTo);
    }
    if (enrollmentExpiresFrom || enrollmentExpiresTo) {
      enrollmentFilters.expiresAt = {};
      if (enrollmentExpiresFrom) enrollmentFilters.expiresAt.gte = new Date(enrollmentExpiresFrom);
      if (enrollmentExpiresTo) enrollmentFilters.expiresAt.lte = new Date(enrollmentExpiresTo);
    }
    if (enrollmentCreatedFrom || enrollmentCreatedTo) {
      enrollmentFilters.createdAt = {};
      if (enrollmentCreatedFrom) enrollmentFilters.createdAt.gte = new Date(enrollmentCreatedFrom);
      if (enrollmentCreatedTo) enrollmentFilters.createdAt.lte = new Date(enrollmentCreatedTo);
    }

    // ---- Fetch lectures with enrollments ----
    let lectures = await prisma.lecture.findMany({
      where: lectureFilters,
      include: {
        attachments: true,
        enrollments: {
          where: Object.keys(enrollmentFilters).length ? enrollmentFilters : undefined,
          include: { user: true, orderItem: true },
        },
      },
    });

    // ---- Manual price filter ----
    if (min_price || max_price) {
      lectures = lectures.filter((lec) => {
        const price = lec.priceCents || 0;
        if (min_price && price < parseInt(min_price)) return false;
        if (max_price && price > parseInt(max_price)) return false;
        return true;
      });
    }

    if (!lectures.length) {
      return ApiError(res, "No lectures found.", HTTP_404_NOT_FOUND);
    }

    // ---- Sorting ----
    const sortableFields = ["title", "priceCents", "durationSec", "createdAt", "updatedAt"];
    if (sortableFields.includes(sort_by)) {
      lectures.sort((a, b) =>
        sort_order.toLowerCase() === "asc"
          ? a[sort_by] > b[sort_by] ? 1 : -1
          : a[sort_by] < b[sort_by] ? 1 : -1
      );
    }

    // ---- Pagination ----
    const totalItems = lectures.length;
    const totalPages = Math.ceil(totalItems / pageSize);
    const paginated = lectures.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);

    return ApiSuccess(
      res,
      {
        data: paginated,
        pagination: { currentPage: pageNumber, totalPages, totalItems, pageSize },
      },
      "Lectures retrieved successfully.",
      HTTP_200_SUCCESS
    );
  } catch (err) {
    logger.error(`List lectures error: ${err.message}`);
    return ApiError(res, "Failed to fetch lectures.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = listLectures;
