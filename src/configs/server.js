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
const prisma = require("./prismaClient");
const { connectProducer, createTopics } = require("./kafka"); // ✅ include createTopics
const { startWorker } = require("../workers/videoProcessorWorker");
const { startConsumer } = require("../workers/videoResultConsumer"); // ✅ Add video result consumer
const path = require("path");
const { specs, swaggerUi } = require("./swagger");
const isEnrolled = require("../middlewares/isEnrolled");
const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || "127.0.0.1";

// ---- middlewares ----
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

// static uploads
const uploadDir = path.join(__dirname, "../../uploads");
app.use(
  "/uploads",
  isEnrolled,
  express.static(uploadDir, {
    setHeaders: (res, filePath) => {
      // CORS headers
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");

      // Set correct MIME type for HLS
      if (filePath.endsWith(".m3u8")) {
        res.setHeader("Content-Type", "application/vnd.apple.mpegurl");
      } else if (filePath.endsWith(".ts")) {
        res.setHeader("Content-Type", "video/MP2T");
      }
    },
  })
);

// rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: "Too many requests, please try again later.",
});

app.use(limiter);

// 404
app.all("*", (req, res) => {
  return ApiError(res, "Route not found", HTTP_404_NOT_FOUND);
});

// ---- startup ----
app.listen(PORT, HOST, async () => {
  logger.info(`Server running on http://${HOST}:${PORT}`);

  try {
    // ✅ Ensure topics exist before using Kafka
    await createTopics();
    logger.info("Kafka topics created/verified");

    // ✅ Connect producer once globally
    await connectProducer();
    logger.info("Kafka producer connected");

    // ✅ Connect DB
    await connect_database();

    // ✅ Start video worker
    startWorker().catch((err) => {
      logger.error("Video worker failed to start", err);
    });

    // ✅ Start video result consumer
    startConsumer().catch((err) => {
      logger.error("Video result consumer failed to start", err);
    });
  } catch (err) {
    logger.error("Startup error:", err);
    process.exit(1);
  }
});

// ---- process handlers ----
process.on("unhandledRejection", (err) => {
  logger.error(err.message);
});

process.on("uncaughtException", (err) => {
  logger.error(err.message);
});

process.on("SIGINT", async () => {
  logger.info("Received SIGINT, shutting down gracefully...");

  try {
    // Disconnect Prisma
    if (prisma) {
      await prisma.$disconnect();
      logger.info("Database disconnected");
    }

    logger.info("Graceful shutdown completed");
    process.exit(0);
  } catch (error) {
    logger.error("Error during shutdown:", error);
    process.exit(1);
  }
});

module.exports = app;
