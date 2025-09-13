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
      return res
        .status(HTTP_400_BAD_REQUEST)
        .json(new ApiError("Provide tabId or subtabId"));
    }

    const assessments = await prisma.assessment.findMany({
      where: { OR: [{ tabId }, { subtabId }] },
      include: { questions: { include: { options: true } } },
    });

    return res
      .status(HTTP_200_SUCCESS)
      .json(new ApiSuccess("Assessments retrieved", assessments));
  } catch (err) {
    logger.error("Get Assessments Error:", err);
    return res
      .status(HTTP_500_INTERNAL_SERVER_ERROR)
      .json(new ApiError("Failed to get assessments"));
  }
};

module.exports = getAssessments;
