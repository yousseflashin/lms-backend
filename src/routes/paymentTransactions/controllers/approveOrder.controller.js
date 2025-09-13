// controllers/order/updateOrderStatusController.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const updateOrderStatusController = async (req, res) => {
  try {
    const { orderId, status, note, transaction } = req.body;

    if (!["PENDING", "APPROVED", "REJECTED", "CANCELLED"].includes(status)) {
      return ApiError(res, "Invalid status provided.", HTTP_400_BAD_REQUEST);
    }

    const approverId = req.user.user_id;
    const order = await prisma.order.findUnique({
      where: { order_id: orderId },
      include: { orderItems: true },
    });

    if (!order) {
      return ApiError(res, "Order not found.", HTTP_404_NOT_FOUND);
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Update order
      const updatedOrder = await tx.order.update({
        where: { order_id: orderId },
        data: {
          status,
          approverId: approverId || null,
          approvedAt: status === "APPROVED" ? new Date() : null,
          note: note || null,
        },
      });

      // 2. Handle transaction (if provided)
      if (transaction) {
        await tx.transaction.upsert({
          where: { order_id: orderId },
          create: {
            orderId,
            paymentMethod: order.paymentMethod || "unknown", // fallback
            code: transaction.code || null,
            amountCents: transaction.amountCents,
            currency: transaction.currency || "EGP",
            success: transaction.success ?? false,
            rawResponse: transaction.rawResponse || {},
          },
          update: {
            paymentMethod: order.paymentMethod || "unknown",
            code: transaction.code || null,
            amountCents: transaction.amountCents,
            currency: transaction.currency || "EGP",
            success: transaction.success ?? false,
            rawResponse: transaction.rawResponse || {},
          },
        });
      }

      // 3. Update enrollment statuses
      let enrollmentStatusUpdate = null;
      if (status === "APPROVED") {
        enrollmentStatusUpdate = { status: "ACTIVE", grantedAt: new Date() };
      } else if (status === "REJECTED") {
        enrollmentStatusUpdate = { status: "REJECTED", grantedAt: null };
      } else if (status === "CANCELLED") {
        enrollmentStatusUpdate = { status: "SUSPENDED" };
      }

      if (enrollmentStatusUpdate) {
        await tx.enrollment.updateMany({
          where: {
            orderItemId: { in: order.orderItems.map((item) => item.id) },
          },
          data: enrollmentStatusUpdate,
        });
      }

      return updatedOrder;
    });

    return ApiSuccess(res, { order: result }, "Order status updated successfully.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`Update order status error: ${error.message}`);
    return ApiError(res, "Failed to update order status.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = updateOrderStatusController;
