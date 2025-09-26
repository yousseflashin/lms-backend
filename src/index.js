const {
  processExpiredSessionsJob,     // Every 1 minute
  checkExpiringSessionsJob,      // Every 5 minutes  
  cleanupOldSessionsJob          // Every 24 hours
} = require("../src/cronJobs/assessmentCronJobs");

setInterval(processExpiredSessionsJob, 60000);
setInterval(checkExpiringSessionsJob, 300000);
setInterval(cleanupOldSessionsJob, 86400000);
require("./configs/server");
