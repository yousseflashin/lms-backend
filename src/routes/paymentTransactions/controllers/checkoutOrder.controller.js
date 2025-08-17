const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const fs = require("fs/promises");
const path = require("path");
const { getImageFolder } = require("../../../utils/storageCreation");

const checkoutController = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      fullName,
      phoneNumber,
      parentPhoneNumber,
      deliveryAddress,
      paymentMethod,
    } = req.body;

    // Fetch cart items
    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: { items: true },
    });

    if (!cart || cart.items.length === 0) {
      return ApiError(res, "Cart is empty.", HTTP_400_BAD_REQUEST);
    }

    // Calculate total
    const totalCents = cart.items.reduce(
      (sum, item) => sum + item.priceCents * item.quantity,
      0
    );

    let paymentReceiptPath = null;

    // Handle receipt file if uploaded
    if (req.file) {
      try {
        const type = "receipts";
        const { absolutePath, relativePath } = await getImageFolder(type, userId);
        const finalAbsolute = path.join(absolutePath, req.file.filename);
        const finalRelative = path.join(relativePath, req.file.filename);

        await fs.rename(req.file.path, finalAbsolute);
        paymentReceiptPath = finalRelative;
      } catch (err) {
        logger.error(`Receipt move error for user ${userId}: ${err.message}`);
        return ApiError(res, "Failed to save payment receipt.", HTTP_500_INTERNAL_SERVER_ERROR);
      }
    }

    // Create order with all info
    const order = await prisma.order.create({
      data: {
        userId,
        totalCents,
        fullName,
        phoneNumber,
        parentPhoneNumber,
        deliveryAddress,
        paymentMethod,
        paymentReceipt: paymentReceiptPath,
        status: "PENDING",
        orderItems: {
          create: cart.items.map((item) => ({
            productType: item.productType,
            productId: item.productId,
            title: item.title,
            quantity: item.quantity,
            priceCents: item.priceCents,
          })),
        },
      },
      include: { orderItems: true }, // ✅ fetch back orderItems so we can use them
    });

    // Now create enrollments (for lecture/course products)
    const enrollmentData = [];
    for (const item of order.orderItems) {
      if (item.productType === "LECTURE") {
        for (let i = 0; i < item.quantity; i++) {
          enrollmentData.push({
            userId,
            lectureId: item.productId, // productId must match lectureId
            orderItemId: item.id,
            status: "PENDING",
          });
        }
      }
    }

    if (enrollmentData.length > 0) {
      await prisma.enrollment.createMany({
        data: enrollmentData,
        skipDuplicates: true, // won’t throw if user already enrolled
      });
    }

    // Clear the cart
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });

    return ApiSuccess(res, { order }, "Checkout completed. Order created.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`Checkout error: ${error.message}`);
    return ApiError(res, "Failed to complete checkout.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};


module.exports = checkoutController;
