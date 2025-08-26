const logger = require('../../../configs/logger');
const { ApiError, ApiSuccess } = require('../../../utils/apiResponse');
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require('../../../utils/statusCodes');
const prisma = require('../../../configs/prismaClient');

const getAllChapters = async (req, res) => {
  try {
    const {
      id,
      courseId,
      yearId, // ✅ filter by year
      title,
      created_from,
      created_to,
      limit = 10,
      page = 1,
      sort_by = "order",
      sort_order = "asc"
    } = req.query;

    const pageNumber = parseInt(page, 10);
    const pageSize = parseInt(limit, 10);

    // ---- FILTERS ----
    const filters = {};
    if (id) filters.id = id;
    if (courseId) filters.courseId = courseId;
    if (title) filters.title = { contains: title, mode: "insensitive" };

    // createdAt range filter
    if (created_from || created_to) {
      filters.createdAt = {};
      if (created_from) {
        const fromDate = new Date(created_from);
        if (isNaN(fromDate)) {
          return ApiError(res, 'Invalid created_from date', HTTP_400_BAD_REQUEST);
        }
        filters.createdAt.gte = fromDate;
      }
      if (created_to) {
        const toDate = new Date(created_to);
        if (isNaN(toDate)) {
          return ApiError(res, 'Invalid created_to date', HTTP_400_BAD_REQUEST);
        }
        filters.createdAt.lte = toDate;
      }
    }

    // ---- FETCH ----
    let allChapters = await prisma.chapter.findMany({
      where: {
        ...filters,
        course: yearId ? { yearId } : undefined, // ✅ filter by year via relation
      },
      include: { course: { include: { year: true } }, lectures: true },
    });

    if (!allChapters.length) {
      return ApiError(res, "No chapters found.", HTTP_404_NOT_FOUND);
    }

    // ---- SORTING ----
    if (['title', 'order', 'createdAt', 'updatedAt'].includes(sort_by)) {
      allChapters.sort((a, b) => {
        if (sort_order.toLowerCase() === 'asc') {
          return a[sort_by] > b[sort_by] ? 1 : -1;
        } else {
          return a[sort_by] < b[sort_by] ? 1 : -1;
        }
      });
    }

    // ---- PAGINATION ----
    const totalItems = allChapters.length;
    const totalPages = Math.ceil(totalItems / pageSize);
    const paginated = allChapters.slice(
      (pageNumber - 1) * pageSize,
      pageNumber * pageSize
    );

    return ApiSuccess(
      res,
      {
        data: paginated,
        pagination: {
          currentPage: pageNumber,
          totalPages: totalPages,
          totalItems: totalItems,
          pageSize: pageSize,
        },
      },
      "Chapters retrieved successfully.",
      HTTP_200_SUCCESS
    );
  } catch (error) {
    logger.error('Error in getAllChapters:', error);
    return ApiError(res, 'Internal Server Error', HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = getAllChapters;
