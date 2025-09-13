const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const removeFromCartController = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const { productType, productId } = req.body;

    const cart = await prisma.cart.findUnique({ where: { userId } });
    if (!cart) return ApiError(res, "Cart not found.", HTTP_400_BAD_REQUEST);

    await prisma.cartItem.deleteMany({
      where: { cartId: cart.cart_id, productType, productId }
    });

    return ApiSuccess(res, null, "Product removed from cart.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`Remove from cart error: ${error.message}`);
    return ApiError(res, "Failed to remove product from cart.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = removeFromCartController;
