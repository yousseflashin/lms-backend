const { ApiError, ApiSuccess } = require("../../../utils/apiResponse");
const {
  HTTP_204_NO_CONTENT,
  HTTP_500_INTERNAL_SERVER_ERROR,
} = require("../../../utils/statusCodes");
const prisma = require("../../../configs/prismaClient");
const logger = require("../../../configs/logger");


const deleteYear = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.year.delete({
      where: { year_id: id },
    });

    return ApiSuccess(res, null, "Year deleted successfully.", HTTP_204_NO_CONTENT);
  } catch (error) {
    logger.error(`Delete Year error: ${error.message}`);
    return ApiError(res, "Failed to delete year.", HTTP_500_INTERNAL_SERVER_ERROR);
  }
};

module.exports = deleteYear;
