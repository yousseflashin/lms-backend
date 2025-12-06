const prisma = require("../configs/prismaClient");
const { ApiError } = require("../utils/apiResponse");
const {
  HTTP_403_FORBIDDEN,
  HTTP_401_UNAUTHORIZED,
} = require("../utils/statusCodes");
const verifyToken = require("../utils/verifyToken");

const isEnrolled = async (req, res, next) => {
  try {
    // Check if path contains "video-attachment"
    if (!req.path.includes("video-attachment")) {
      // Skip auth/enrollment check for non-video files
      return next();
    }

    // ----------------- AUTHENTICATION -----------------
    if (!req.headers.authorization) {
      return ApiError(
        res,
        "Unauthorized: token is not provided",
        HTTP_401_UNAUTHORIZED
      );
    }

    const token = req.headers.authorization.split(" ")[1];
    const payload = await verifyToken(token, process.env.JWT_SECRET);

    if (!payload) {
      return ApiError(res, "Unauthorized: token is invalid", HTTP_401_UNAUTHORIZED);
    }

    const user = await prisma.user.findUnique({
      where: { user_id: payload.id },
    });

    if (!user) {
      return ApiError(res, "Unauthorized: user does not exist", HTTP_401_UNAUTHORIZED);
    }

    if (user.isActive === false) {
      return ApiError(res, "Unauthorized: user is not active", HTTP_401_UNAUTHORIZED);
    }

    req.user = user;

    // ----------------- ENROLLMENT -----------------
    const parts = req.path.split("/").filter(Boolean);
    const vaIndex = parts.indexOf("video-attachment");

    if (vaIndex === -1) {
      return ApiError(res, "Forbidden: invalid media path", HTTP_403_FORBIDDEN);
    }

    const lectureIdIndex = vaIndex + 4;
    const lectureId = parts[lectureIdIndex];

    if (!lectureId) {
      return ApiError(res, "Forbidden: could not resolve lectureId from path", HTTP_403_FORBIDDEN);
    }

    const lecture = await prisma.lecture.findUnique({
      where: { lecture_id: lectureId },
    });

    if (!lecture) {
      return ApiError(res, "Forbidden: lecture does not exist", HTTP_403_FORBIDDEN);
    }

    // Check if lecture is free (bypass enrollment check)
    if (lecture.priceCents === null || lecture.priceCents === 0) {
      req.lecture = lecture;
      req.enrollment = null; // No enrollment needed for free lectures
      return next();
    }

    const enrollment = await prisma.enrollment.findFirst({
      where: {
        userId: req.user.user_id,
        lectureId: lecture.lecture_id,
        status: "ACTIVE",
        expiresAt: { gt: new Date() },
      },
    });

    if (!enrollment) {
      return ApiError(res, "Forbidden: user is not enrolled in this lecture", HTTP_403_FORBIDDEN);
    }

    req.lecture = lecture;
    req.enrollment = enrollment;

    next();
  } catch (err) {
    console.error("isEnrolled middleware error:", err);
    return ApiError(res, "Unauthorized: internal error", HTTP_401_UNAUTHORIZED);
  }
};

module.exports = isEnrolled;
