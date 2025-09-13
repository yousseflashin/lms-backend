const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const getAllYears = async (req, res) => {
  try {
    const {
      id,
      courseId,
      title,
      created_from,
      created_to,
      limit = 10,
      page = 1,
      sort_by = "grade",
      sort_order = "asc",
    } = req.query;

    const filters = {};
    if (id) filters.year_id = id;
    if (courseId) filters.courseId = courseId;
    if (title) filters.title = { contains: title, mode: "insensitive" };

    if (created_from || created_to) {
      filters.createdAt = {};
      if (created_from) {
        const fromDate = new Date(created_from);
        if (isNaN(fromDate)) return ApiError(res, "Invalid created_from date", HTTP_400_BAD_REQUEST);
        filters.createdAt.gte = fromDate;
      }
      if (created_to) {
        const toDate = new Date(created_to);
        if (isNaN(toDate)) return ApiError(res, "Invalid created_to date", HTTP_400_BAD_REQUEST);
        filters.createdAt.lte = toDate;
      }
    }

    let years = await prisma.year.findMany({
      where: filters,
      include: { course: true, students: true },
    });

    if (!years.length) return ApiError(res, "No years found.", HTTP_404_NOT_FOUND);

    if (["title", "grade", "createdAt", "updatedAt"].includes(sort_by)) {
      years.sort((a, b) => {
        if (sort_order.toLowerCase() === "asc") {
          return a[sort_by] > b[sort_by] ? 1 : -1;
        } else {
          return a[sort_by] < b[sort_by] ? 1 : -1;
        }
      });
    }

    const pageNumber = parseInt(page, 10);
    const pageSize = parseInt(limit, 10);
    const totalItems = years.length;
    const totalPages = Math.ceil(totalItems / pageSize);
    const paginated = years.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);

    return ApiSuccess(
      res,
      { data: paginated, pagination: { currentPage: pageNumber, totalPages, totalItems, pageSize } },
      "Years fetched successfully.",
      HTTP_200_SUCCESS
    );
  } catch (error) {
    logger.error(`Get All Years error: ${error.message}`);
    return ApiError(res, "Failed to fetch years.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = getAllYears;
