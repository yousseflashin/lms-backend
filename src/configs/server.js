const express = require("express");
const app = express();
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const mainRouter = require("./routes");
const connect_database = require("./db");
const logger = require("./logger");
const { ApiError } = require("../utils/apiResponse");
const { HTTP_404_NOT_FOUND } = require("../utils/statusCodes");
//const prisma = require("./prismaClient");
const { connectProducer } = require("./kafka");
const {startWorker} = require("../workers/videoProcessorWorker");
const path = require("path");
const { specs, swaggerUi } = require("./swagger");
const ADMIN_SERVER_PORT = process.env.ADMIN_SERVER_PORT || 3001;

app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    logger.info(
      `${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`
    );
  });
  next();
});

app.use(cors({ origin: "*" }));

app.use(
  helmet({
    crossOriginResourcePolicy: false,
  })
);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Swagger UI setup
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(specs));

app.use(mainRouter);
const uploadDir = path.join(__dirname, "../../uploads");
app.use(
  "/uploads",
  express.static(uploadDir, {
    setHeaders: (res, path) => {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  })
);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: "Too many requests, please try again later.",
});

app.use(limiter);

app.all("*", (req, res) => {
  return ApiError(res, "Route not found", HTTP_404_NOT_FOUND);
});



app.listen(ADMIN_SERVER_PORT, "127.0.0.1", async () => {
  logger.info(`Server running on port ${ADMIN_SERVER_PORT}`);
  await connectProducer();   // <<<< Connect Kafka producer here
   logger.info("Kafka producer connected");
  await connect_database();
    startWorker().catch(err => {
    logger.error('Video worker failed to start', err);
  });

});

process.on("unhandledRejection", (err) => {
  logger.error(err.message);
});

process.on("uncaughtException", (err) => {
  logger.error(err.message);
});

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  process.exit(0);
});

module.exports = app;
