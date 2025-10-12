// jobs/checkEnrollmentExpiry.js
const prisma = require("../configs/prismaClient");
const logger = require("../configs/logger");

const checkEnrollmentExpiry = async () => {
  try {
    logger.info("Running checkEnrollmentExpiry cron job");

    const now = new Date();
    logger.info(`Looking for enrollments expiring before ${now.toISOString()}`);

    // Fetch expired enrollments
    const expiredEnrollments = await prisma.enrollment.findMany({
      where: {
        expiresAt: { lte: now },
        status: "ACTIVE",
      },
      select: {
        enrollment_id: true,
        userId: true,
        lectureId: true,
        expiresAt: true,
      },
    });

    if (expiredEnrollments.length === 0) {
      logger.info("No expired enrollments found.");
      return;
    }

    logger.info(
      `Found ${expiredEnrollments.length} expired enrollments. Updating status...`
    );

    // Perform transaction to update enrollments
    await prisma.$transaction(async (tx) => {
      const expiredIds = expiredEnrollments.map((e) => e.enrollment_id);

      await tx.enrollment.updateMany({
        where: { enrollment_id: { in: expiredIds } },
        data: { status: "COMPLETED" },
      });

      logger.info(
        `Marked ${expiredIds.length} enrollments as COMPLETED.`
      );
    });

    logger.info("checkEnrollmentExpiry cron job completed successfully.");
  } catch (error) {
    logger.error("Error in checkEnrollmentExpiry cron job:", error);
  }
};

module.exports = checkEnrollmentExpiry;
