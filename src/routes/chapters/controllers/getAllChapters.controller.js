const logger = require("../../../configs/logger");
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");

const getAllChapters = async (req, res) => {
  try {
    const {
      id,
      yearId,   // ✅ main relation filter
      courseId, // ✅ additional relation filter
      title,
      created_from,
      created_to,
      limit = 10,
      page = 1,
      sort_by = "order",
      sort_order = "asc",
    } = req.query;

    const pageNumber = parseInt(page, 10);
    const pageSize = parseInt(limit, 10);

        // ---- FILTERS ----
    const filters = {};
    if (id) filters.chapter_id = id; // ✅ match schema field
    if (yearId || courseId) {
      filters.year = {};
      if (yearId) filters.year.year_id = yearId;
      if (courseId) filters.year.course = { course_id: courseId };
    }
    if (title) filters.title = { contains: title, mode: "insensitive" };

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

    // ---- ORDER BY ----
    const validSortFields = ["title", "order", "createdAt", "updatedAt"];
    const orderBy = validSortFields.includes(sort_by)
      ? { [sort_by]: sort_order.toLowerCase() === "asc" ? "asc" : "desc" }
      : { order: "asc" };

    // ---- FETCH PAGINATED ----
    const [allChapters, totalItems] = await Promise.all([
      prisma.chapter.findMany({
        where: filters,
        include: {
          year: {
            include: { course: true }, // ✅ link back to course if needed
          },
          lectures: true,
        },
        orderBy,
        skip: (pageNumber - 1) * pageSize,
        take: pageSize,
      }),
      prisma.chapter.count({ where: filters }),
    ]);

    if (!allChapters.length) {
      return ApiError(res, "No chapters found.", HTTP_404_NOT_FOUND);
    }

    const totalPages = Math.ceil(totalItems / pageSize);

    return ApiSuccess(
      res,
      {
        data: allChapters,
        pagination: {
          currentPage: pageNumber,
          totalPages,
          totalItems,
          pageSize,
        },
      },
      "Chapters retrieved successfully.",
      HTTP_200_SUCCESS
    );
  } catch (error) {
    logger.error("Error in getAllChapters:", error);
    return ApiError(res, "Internal Server Error", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = getAllChapters;