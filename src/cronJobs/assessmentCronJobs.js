// cronJobs/assessmentCronJobs.js
const { processExpiredSessions, getSessionsExpiringSoon, cleanupOldSessions } = require('../utils/assessmentAutoMarking');
const logger = require('../configs/logger');

/**
 * Assessment Management Cron Jobs
 * Simple functions for setInterval implementation
 */

/**
 * Process expired assessment sessions
 * Run this every minute (60,000 ms)
 */
const processExpiredSessionsJob = async () => {
  try {
    const processed = await processExpiredSessions();
    if (processed > 0) {
      logger.info(`Processed ${processed} expired assessment sessions`);
    }
  } catch (error) {
    logger.error('Error in expired sessions cron job:', error);
  }
};

/**
 * Check for sessions expiring soon
 * Run this every 5 minutes (300,000 ms)
 */
const checkExpiringSessionsJob = async () => {
  try {
    const expiringSoon = await getSessionsExpiringSoon(5);
    if (expiringSoon.length > 0) {
      logger.info(`${expiringSoon.length} assessment sessions expiring in next 5 minutes`);

      // Log details for monitoring
      expiringSoon.forEach(session => {
        logger.info(`Session ${session.session_id} for user ${session.user.firstName} ${session.user.lastName} expires soon`);
      });
    }
  } catch (error) {
    logger.error('Error in expiring warning cron job:', error);
  }
};

/**
 * Cleanup old assessment sessions
 * Run this daily (86,400,000 ms)
 */
const cleanupOldSessionsJob = async () => {
  try {
    const cleaned = await cleanupOldSessions(30); // 30 days old
    if (cleaned > 0) {
      logger.info(`Cleaned up ${cleaned} old assessment sessions`);
    }
  } catch (error) {
    logger.error('Error in cleanup cron job:', error);
  }
};

module.exports = {
  processExpiredSessionsJob,     // Every 1 minute
  checkExpiringSessionsJob,      // Every 5 minutes  
  cleanupOldSessionsJob          // Every 24 hours
};