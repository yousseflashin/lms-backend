const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const checkoutSummaryController = async (req, res) => {
  try {
    const userId = req.user.user_id; // ✅ match schema

    // Fetch user's cart with items
    const cart = await prisma.cart.findUnique({
      where: { userId }, // ✅ schema: userId is unique in Cart
      include: { items: true },
    });

    if (!cart || cart.items.length === 0) {
      return ApiSuccess(
        res,
        { items: [], totalCents: 0 },
        "Cart is empty.",
        HTTP_200_SUCCESS
      );
    }

    // Calculate total
    const totalCents = cart.items.reduce(
      (sum, item) => sum + item.priceCents * item.quantity,
      0
    );

    return ApiSuccess(
      res,
      { items: cart.items, totalCents },
      "Cart summary retrieved successfully.",
      HTTP_200_SUCCESS
    );
  } catch (error) {
    logger.error(`Checkout summary error: ${error.message}`);
    return ApiError(
      res,
      "Failed to retrieve checkout summary.",
      HTTP_500_INTERNAL_SERVER_ERROR
    );
  }
};

module.exports = checkoutSummaryController;
