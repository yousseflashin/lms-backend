// controllers/assessments/getAssessments.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_400_BAD_REQUEST,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const getAssessments = async (req, res) => {
  try {
    const { tabId, subtabId } = req.query;

    if (!tabId && !subtabId) {
      return ApiError(res, "Provide tabId or subtabId", HTTP_400_BAD_REQUEST);
    }

    const assessments = await prisma.assessment.findMany({
      where: { OR: [{ tabId }, { subtabId }] },
      include: { questions: { include: { options: true } } },
    });

    return ApiSuccess(res, assessments, "Assessments retrieved", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error("Get Assessments Error:", err);
    return ApiError(res, "Failed to get assessments", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = getAssessments;
