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
    const userId = req.user.user_id; // schema uses user_id
    const { productType, productId, quantity = 1 } = req.body;

    // 1. Find or create cart
    let cart = await prisma.cart.findUnique({ where: { userId } });
    if (!cart) {
      cart = await prisma.cart.create({ data: { userId } });
    }

    // 2. Check if item already exists
    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productType_productId: {
          cartId: cart.cart_id,
          productType,
          productId,
        },
      },
    });

    // 🚫 If lecture already exists -> block (only 1 allowed per lecture)
    if (existingItem && productType === "LECTURE") {
      return ApiError(
        res,
        "You have already added this lecture to your cart.",
        HTTP_400_BAD_REQUEST
      );
    }

    let title, priceCents;

    // 3. Handle lecture products
    if (productType === "LECTURE") {
      const lecture = await prisma.lecture.findUnique({
        where: { lecture_id: productId },
      });

      if (!lecture || lecture.priceCents == null) {
        return ApiError(res, "Lecture not available for purchase.", HTTP_400_BAD_REQUEST);
      }

      title = lecture.title;
      priceCents = lecture.priceCents;
    } else if (productType === "BOOK") {
      const book = await prisma.book.findUnique({
        where: { book_id: productId },
      });

      if (!book) {
        return ApiError(res, "Book not available for purchase.", HTTP_400_BAD_REQUEST);
      }

      title = book.title;
      priceCents = Number(book.priceCents);
    } else {
      return ApiError(res, "Unsupported product type.", HTTP_400_BAD_REQUEST);
    }

    // 4. Update or create item
    if (existingItem) {
      await prisma.cartItem.update({
        where: { cart_item_id: existingItem.cart_item_id },
        data: { quantity: existingItem.quantity + quantity },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.cart_id,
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
