const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const viewCartController = async (req, res) => {
  try {
    const userId = req.user.user_id;

    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: { items: true }
    });

    if (!cart) {
      return ApiSuccess(res, { items: [], totalCents: 0 }, "Cart is empty.", HTTP_200_SUCCESS);
    }

    const totalCents = cart.items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);

    return ApiSuccess(res, { items: cart.items, totalCents }, "Cart retrieved successfully.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`View cart error: ${error.message}`);
    return ApiError(res, "Failed to retrieve cart.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = viewCartController;
