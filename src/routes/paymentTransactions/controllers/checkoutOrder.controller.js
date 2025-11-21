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

// --------- Helper functions ---------
const getCurrentYear = () => {
  const startYear = 1744;
  const today = new Date();
  const sep11 = new Date(today.getFullYear(), 8, 11); // Sept 11
  let year = startYear + (today.getFullYear() - 2025);
  if (today >= sep11) year += 1;
  return year;
};

const generateUsableOrderId = async (userGrade) => {
  const year = getCurrentYear();

  const lastOrder = await prisma.order.findFirst({
    where: { usableOrderId: { contains: `${year}-${userGrade}-` } },
    orderBy: { createdAt: "desc" },
  });

  let counter = 1;
  if (lastOrder && lastOrder.usableOrderId) {
    const match = lastOrder.usableOrderId.match(/-(\d+)$/);
    if (match) counter = parseInt(match[1]) + 1;
  }

  const counterStr = counter.toString().padStart(5, "0");
  return `${year}-${userGrade}-${counterStr}`;
};

// ✅ Updated: Recite ID format now includes grade, chapter, lecture, and date
// ✅ Updated: Recite ID format now includes grade, chapter, lecture, and date with counter for uniqueness
const generateReciteIdForOrder = async (firstName, grade, chapterName, lectureName) => {
  const today = new Date();
  const day = String(today.getDate()).padStart(2, "0");
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const year = today.getFullYear();

  // Find the last order to get the counter
  const lastOrder = await prisma.order.findFirst({
    where: {
      NOT: {
        OR: [
          { reciteId: null },
          { reciteId: "" }
        ]
      }
    },
    orderBy: { createdAt: "desc" },
  });

  let counter = 1;
  if (lastOrder && lastOrder.reciteId) {
    // Extract counter from the end of reciteId (assuming format ends with -counter)
    const match = lastOrder.reciteId.match(/-(\d+)$/);
    if (match) counter = parseInt(match[1]) + 1;
  }

  const counterStr = counter.toString().padStart(5, "0");

  // Sanitize names to avoid spaces or special characters
  const safe = (str) =>
    String(str || "")
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9\-]/g, "");

  const reciteId = `recite-${safe(firstName)}-${safe(grade)}-${safe(
    chapterName
  )}-${safe(lectureName)}-${day}-${month}-${year}-${counterStr}`;

  return reciteId;
};

// --------- Controller ---------
const checkoutController = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const { fullName, phoneNumber, parentPhoneNumber, deliveryAddress, paymentMethod } = req.body;

    // Fetch user info
    const user = await prisma.user.findUnique({ where: { user_id: userId } });
    if (!user) return ApiError(res, "User not found.", HTTP_400_BAD_REQUEST);

    // Fetch cart with items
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

    // --------- Handle receipt upload ---------
    let paymentReceiptPath = null;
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

    // Generate IDs
    const usableOrderId = await generateUsableOrderId(user.gradeLevel);

    // You can use the first lecture/chapter from the cart to generate the recite ID
    // or modify this logic as needed.
    const firstLecture = cart.items.find((i) => i.productType === "LECTURE");
    const chapterName = firstLecture?.chapterName || "general";
    const lectureName = firstLecture?.title || "order";

    const orderReciteId = await generateReciteIdForOrder(
      user.firstName,
      user.gradeLevel,
      chapterName,
      lectureName
    );

    // --------- Create order ---------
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
        usableOrderId,
        reciteId: orderReciteId,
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
      include: { orderItems: true },
    });

    // --------- Enrollments for LECTURE items ---------
    for (const item of order.orderItems) {
      if (item.productType === "LECTURE") {
        for (let i = 0; i < item.quantity; i++) {
          try {
            await prisma.enrollment.upsert({
              where: {
                userId_lectureId: { userId, lectureId: item.productId },
              },
              update: { status: "PENDING", orderItemId: item.order_item_id },
              create: {
                userId,
                lectureId: item.productId,
                orderItemId: item.order_item_id,
                status: "PENDING",
              },
            });
          } catch (err) {
            logger.error(
              `Enrollment error for user ${userId}, lecture ${item.productId}: ${err.message}`
            );
          }
        }
      }
    }

    // --------- Clear cart ---------
    await prisma.cartItem.deleteMany({ where: { cartId: cart.cart_id } });

    return ApiSuccess(res, { order }, "Checkout completed. Order created.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`Checkout error: ${error.message}`);
    return ApiError(res, "Failed to complete checkout.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = checkoutController;
