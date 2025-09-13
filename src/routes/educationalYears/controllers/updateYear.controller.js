const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_200_SUCCESS,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");

const updateYear = async (req, res) => {
  try {
    const { id } = req.params;

    const updatedYear = await prisma.year.update({
      where: { year_id: id },
      data: { ...req.body }, // directly update using request body
    });

    return ApiSuccess(res, updatedYear, "Year updated successfully.", HTTP_200_SUCCESS);
  } catch (error) {
    logger.error(`Update Year error: ${error.message}`);
    return ApiError(res, "Failed to update year.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = updateYear;
