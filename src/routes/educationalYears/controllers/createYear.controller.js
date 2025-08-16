const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_400_BAD_REQUEST,
  HTTP_201_CREATED,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

// Create Year
const createYear = async (req, res) => {
  try {
    const { title, order } = req.body;

    if (!title || typeof order !== "number") {
      return ApiError(res, "Title and order are required.", HTTP_400_BAD_REQUEST);
    }

    const year = await prisma.year.create({
      data: { title, order },
    });

    return ApiSuccess(res, year, "Year created successfully.", HTTP_201_CREATED);
  } catch (error) {
    logger.error(`Create Year error: ${error.message}`);
    return ApiError(res, "Failed to create year.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};


module.exports = createYear;
