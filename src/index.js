const logger = require("./configs/logger");

try {
  const {
    processExpiredSessionsJob,     // Every 1 minute
    checkExpiringSessionsJob,      // Every 5 minutes  
    cleanupOldSessionsJob          // Every 24 hours
  } = require("./cronJobs/assessmentCronJobs");

  // Start cron jobs with error handling
  setInterval(() => {
    processExpiredSessionsJob().catch(err => {
      logger.error(`processExpiredSessionsJob failed: ${err.message}`);
    });
  }, 60000);

  setInterval(() => {
    checkExpiringSessionsJob().catch(err => {
      logger.error(`checkExpiringSessionsJob failed: ${err.message}`);
    });
  }, 300000);

  setInterval(() => {
    cleanupOldSessionsJob().catch(err => {
      logger.error(`cleanupOldSessionsJob failed: ${err.message}`);
    });
  }, 86400000);

  logger.info("Cron jobs started successfully");
} catch (err) {
  logger.error(`Failed to initialize cron jobs: ${err.message}`);
}

try {
  require("./configs/server");
} catch (err) {
  logger.error(`Failed to start server: ${err.message}`);
  process.exit(1);
}
