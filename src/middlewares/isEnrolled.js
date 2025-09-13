const prisma = require("../configs/prismaClient");
const { ApiError } = require("../utils/apiResponse");
const { HTTP_403_FORBIDDEN, HTTP_401_UNAUTHORIZED } = require("../utils/statusCodes");

const isEnrolled = async (req, res, next) => {
  try {
    // Make sure isAuthenticated ran before
    if (!req.user) {
      return ApiError(res, "Unauthorized: user not found in request", HTTP_401_UNAUTHORIZED);
    }

    // 1) Extract lectureId from path
    // Example:
    // /uploads/video-attachment/:yearTitle/:courseTitle/:lectureTitle/:lectureId/videos/hls/master.m3u8
    const parts = req.path.split("/").filter(Boolean);
    const vaIndex = parts.indexOf("video-attachment");

    if (vaIndex === -1) {
      return ApiError(res, "Forbidden: invalid media path", HTTP_403_FORBIDDEN);
    }

    // After video-attachment:
    const lectureIdIndex = vaIndex + 4;
    const lectureId = parts[lectureIdIndex];

    if (!lectureId) {
      return ApiError(res, "Forbidden: could not resolve lectureId from path", HTTP_403_FORBIDDEN);
    }

    // 2) Lookup lecture by ID
    const lecture = await prisma.lecture.findUnique({
      where: { lecture_id: lectureId },
    });

    if (!lecture) {
      return ApiError(res, "Forbidden: lecture does not exist", HTTP_403_FORBIDDEN);
    }

    // 3) Enrollment check
    const enrollment = await prisma.enrollment.findFirst({
      where: {
        userId: req.user.user_id,
        lectureId: lecture.lecture_id,
        status: { in: ["ACTIVE", "APPROVED", "GRANTED"] }, // tweak for your schema
        expiresAt: { gt: new Date() },
      },
    });

    if (!enrollment) {
      return ApiError(res, "Forbidden: user is not enrolled in this lecture", HTTP_403_FORBIDDEN);
    }

    // Attach useful info
    req.lecture = lecture;
    req.enrollment = enrollment;

    next();
  } catch (err) {
    console.error("isEnrolled middleware error:", err);
    return ApiError(res, "Unauthorized: internal error", HTTP_401_UNAUTHORIZED);
  }
};

module.exports = isEnrolled;
