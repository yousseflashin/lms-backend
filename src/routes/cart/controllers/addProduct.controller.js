const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const addToCartController = async (req, res) => {
  try {
    const userId = req.user.id;
    const { productType, productId, quantity = 1 } = req.body;

    // Find or create cart
    let cart = await prisma.cart.findUnique({ where: { userId } });
    if (!cart) {
      cart = await prisma.cart.create({ data: { userId } });
    }

    // Check if item already exists
    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productType_productId: {
          cartId: cart.id,
          productType,
          productId,
        },
      },
    });

    // 🚫 If lecture already exists -> block
    if (existingItem && productType === "LECTURE") {
      return ApiError(
        res,
        "You have already added this lecture to your cart.",
        HTTP_400_BAD_REQUEST
      );
    }

    let title, priceCents;

    if (productType === "LECTURE") {
      // ✅ Fetch details from Lecture model
      const lecture = await prisma.lecture.findUnique({
        where: { id: productId },
      });

      if (!lecture || !lecture.purchasable) {
        return ApiError(res, "Lecture not available for purchase.", HTTP_400_BAD_REQUEST);
      }

      title = lecture.title;
      priceCents = lecture.priceCents;
    } else {
      // ✅ Other product types: trust client input (or fetch from relevant model)
      title = req.body.title;
      priceCents = req.body.priceCents;
    }

    if (existingItem) {
      // Non-lecture case: increment
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: existingItem.quantity + quantity },
      });
    } else {
      // Create new cart item
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productType,
          productId,
          title,
          priceCents,
          quantity,
        },
      });
    }

    return ApiSuccess(res, null, "Product added to cart.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`Add to cart error: ${error.message}`);
    return ApiError(res, "Failed to add product to cart.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = addToCartController;
