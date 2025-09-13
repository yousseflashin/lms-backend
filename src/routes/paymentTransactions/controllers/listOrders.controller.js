const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

// List Orders
const listOrders = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      orderId,
      userId,
      status,
      phoneNumber,
      fullName,
      paymentMethod,
      minTotal,
      maxTotal,
      startDate,
      endDate,
    } = req.query;

    const pageNumber = parseInt(page, 10);
    const pageSize = parseInt(limit, 10);

    // ---- FILTERS ----
    const filters = {};
    if (orderId) filters.order_id = orderId; // ✅ match schema
    if (userId) filters.user_id = userId; // ✅ match schema
    if (status) filters.status = status;
    if (phoneNumber) {
      filters.phone_number = { contains: phoneNumber, mode: "insensitive" }; // ✅ match schema
    }
    if (fullName) {
      filters.full_name = { contains: fullName, mode: "insensitive" }; // ✅ match schema
    }
    if (paymentMethod) filters.payment_method = paymentMethod; // ✅ match schema

    if (minTotal || maxTotal) {
      filters.total_cents = {}; // ✅ match schema
      if (minTotal) filters.total_cents.gte = parseInt(minTotal, 10);
      if (maxTotal) filters.total_cents.lte = parseInt(maxTotal, 10);
    }

    if (startDate || endDate) {
      filters.created_at = {}; // ✅ match schema
      if (startDate) {
        const fromDate = new Date(startDate);
        if (isNaN(fromDate)) {
          return ApiError(res, "Invalid startDate format", HTTP_400_BAD_REQUEST);
        }
        filters.created_at.gte = fromDate;
      }
      if (endDate) {
        const toDate = new Date(endDate);
        if (isNaN(toDate)) {
          return ApiError(res, "Invalid endDate format", HTTP_400_BAD_REQUEST);
        }
        filters.created_at.lte = toDate;
      }
    }

    // ---- FETCH ----
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: filters,
        skip: (pageNumber - 1) * pageSize,
        take: pageSize,
        orderBy: { created_at: "desc" }, // ✅ match schema
        include: {
          user: true, // ✅ relation is correct, Prisma auto maps user_id → user
          order_items: true, // ✅ match schema
          transaction: true,
        },
      }),
      prisma.order.count({ where: filters }),
    ]);

    if (!orders.length) {
      return ApiError(res, "No orders found.", HTTP_404_NOT_FOUND);
    }

    // ---- RESPONSE ----
    return ApiSuccess(
      res,
      {
        data: orders,
        pagination: {
          currentPage: pageNumber,
          totalPages: Math.ceil(total / pageSize),
          totalItems: total,
          pageSize: pageSize,
        },
      },
      "Orders fetched successfully.",
      HTTP_200_SUCCESS
    );
  } catch (error) {
    logger.error(`List Orders error: ${error.message}`);
    return ApiError(res, "Failed to fetch orders.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = listOrders;
