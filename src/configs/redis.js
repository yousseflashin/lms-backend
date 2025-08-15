const Redis = require("ioredis");
const dotenv = require("dotenv");
const logger = require("./logger");
dotenv.config();

global.redisClient =
  global.redisClient ||
  new Redis({
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db: 0,
  });

global.redisClient.on("connect", () => {
  logger.info("Redis connected successfully");
});

global.redisClient.on("error", (err) => {
  logger.error(`Redis error: ${err.message}`);
});

module.exports = global.redisClient;
