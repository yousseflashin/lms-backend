const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_400_BAD_REQUEST,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const getAllCourses = async (req, res) => {
  try {
    const {
      id,
      yearId,
      mentorId,
      title,
      created_from,
      created_to,
      limit = 10,
      page = 1,
      sort_by = "createdAt",
      sort_order = "desc",
    } = req.query;

    const pageNumber = parseInt(page, 10);
    const pageSize = parseInt(limit, 10);

    // ---- FILTERS ----
    const filters = {};
    if (id) filters.course_id = id;
    if (mentorId) filters.mentorId = mentorId;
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

    // ---- FETCH DATA ----
    let courses = await prisma.course.findMany({
      where: {
        ...filters,
        years: yearId ? { some: { year_id: yearId } } : undefined, // ✅ filter by yearId relation
      },
      include: {
        years: {
          include: { chapters: true },
        },
        mentor: true,
      },
    });

    if (!courses.length) {
      return ApiError(res, "No courses found.", HTTP_404_NOT_FOUND);
    }

    // ---- SORTING ----
    if (["title", "createdAt", "updatedAt"].includes(sort_by)) {
      courses.sort((a, b) => {
        if (sort_order.toLowerCase() === "asc") {
          return a[sort_by] > b[sort_by] ? 1 : -1;
        } else {
          return a[sort_by] < b[sort_by] ? 1 : -1;
        }
      });
    }

    // ---- PAGINATION ----
    const totalItems = courses.length;
    const totalPages = Math.ceil(totalItems / pageSize);
    const paginated = courses.slice(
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
      "Courses fetched successfully.",
      HTTP_200_SUCCESS
    );
  } catch (error) {
    logger.error(`Get All Courses error: ${error.message}`);
    return ApiError(res, "Failed to fetch courses.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = getAllCourses;
