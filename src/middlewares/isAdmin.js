const prisma = require("../configs/prismaClient");
const { ApiError } = require("../utils/apiResponse");
const { HTTP_401_UNAUTHORIZED } = require("../utils/statusCodes");
const verifyToken = require("../utils/verifyToken");

const isAdmin = async (req, res, next) => {
  if (!req.headers.authorization)
    return ApiError(
      res,
      "Unauthorized: token is not provided",
      HTTP_401_UNAUTHORIZED
    );

  const token = req.headers.authorization.split(" ")[1];

  const payload = await verifyToken(token, process.env.JWT_SECRET);

  if (!payload)
    return ApiError(
      res,
      "Unauthorized: token is invalid",
      HTTP_401_UNAUTHORIZED
    );

  const user_id = payload.id;

  const user = await prisma.user.findUnique({
    where: { id: user_id },
  });

  if (!user)
    return ApiError(
      res,
      "Unauthorized: user does not exist",
      HTTP_401_UNAUTHORIZED
    );

  if (user.isActive === false) {
    return ApiError(
      res,
      "Unauthorized: user is not active",
      HTTP_401_UNAUTHORIZED
    );
  }

  if (user.role !== "ADMIN" && user.role !== "MENTOR")
    return ApiError(
      res,
      "Unauthorized: user is not an admin or mentor",
      HTTP_401_UNAUTHORIZED
    );
  
  req.user = user;

  next();
};

module.exports = isAdmin;
