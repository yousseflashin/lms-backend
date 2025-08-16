const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_200_SUCCESS,
  HTTP_201_CREATED,
  HTTP_204_NO_CONTENT,
  HTTP_404_NOT_FOUND,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

// Get All Years
const getAllYears = async (req, res) => {
  try {
    const years = await prisma.year.findMany({
      orderBy: { order: "asc" },
      include: { courses: true },
    });

    return ApiSuccess(res, years, "Years fetched successfully.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`Get All Years error: ${error.message}`);
    return ApiError(res, "Failed to fetch years.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};



module.exports = getAllYears;


