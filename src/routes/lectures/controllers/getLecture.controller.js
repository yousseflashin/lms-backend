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
      id,
      chapterId,
      title,
      purchasable,
      min_price,
      max_price,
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
    if (id) filters.id = id;
    if (chapterId) filters.chapterId = chapterId;
    if (title) filters.title = { contains: title, mode: "insensitive" };

    if (typeof purchasable !== "undefined") {
      if (purchasable === "true") filters.purchasable = true;
      else if (purchasable === "false") filters.purchasable = false;
    }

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

    // ---- FETCH ----
    let lectures = await prisma.lecture.findMany({
      where: filters,
      include: { attachments: true },
    });

    // Manual price filter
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

    // ---- SORTING ----
    if (["title", "priceCents", "durationSec", "createdAt", "updatedAt"].includes(sort_by)) {
      lectures.sort((a, b) => {
        if (sort_order.toLowerCase() === "asc") {
          return a[sort_by] > b[sort_by] ? 1 : -1;
        } else {
          return a[sort_by] < b[sort_by] ? 1 : -1;
        }
      });
    }

    // ---- PAGINATION ----
    const totalItems = lectures.length;
    const totalPages = Math.ceil(totalItems / pageSize);
    const paginated = lectures.slice(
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
      "Lectures retrieved successfully.",
      HTTP_200_SUCCESS
    );
  } catch (err) {
    logger.error(`List lectures error: ${err.message}`);
    return ApiError(res, "Failed to fetch lectures.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = listLectures;
