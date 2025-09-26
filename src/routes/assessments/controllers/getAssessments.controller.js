// controllers/assessments/getAssessments.js
const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_400_BAD_REQUEST,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");
const { getAssessmentReadinessInfo } = require("../../../utils/assessmentValidation");

const getAssessments = async (req, res) => {
  try {
    const { tabId, subtabId } = req.query;
    const user = req.user;
    const isAdmin = user?.role === 'ADMIN';

    if (!tabId && !subtabId) {
      return ApiError(res, "Provide tabId or subtabId", HTTP_400_BAD_REQUEST);
    }

    const assessments = await prisma.assessment.findMany({
      where: { OR: [{ tabId }, { subtabId }] },
      include: {
        questions: {
          include: { options: true },
          orderBy: { order: "asc" }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    // Add readiness information for each assessment (for admin users)
    const assessmentsWithReadiness = await Promise.all(
      assessments.map(async (assessment) => {
        if (isAdmin) {
          const readinessInfo = await getAssessmentReadinessInfo(assessment.assessment_id);
          return {
            ...assessment,
            readiness: readinessInfo
          };
        }
        return assessment;
      })
    );

    return ApiSuccess(res, assessmentsWithReadiness, "Assessments retrieved", HTTP_200_SUCCESS);
  } catch (err) {
    logger.error("Get Assessments Error:", err);
    return ApiError(res, "Failed to get assessments", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = getAssessments;
