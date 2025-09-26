// utils/assessmentTimeUtils.js
const logger = require("../configs/logger");

/**
 * Check if an assessment is currently available based on time settings
 * @param {Object} assessment - Assessment object with time settings
 * @returns {Object} - { available: boolean, reason?: string, timeLeft?: number }
 */
const checkAssessmentAvailability = (assessment) => {
  const now = new Date();
  const { timeType, startTime, endTime, durationMinutes } = assessment;

  switch (timeType) {
    case 'OPEN':
      // No restrictions - always available
      return { available: true };

    case 'INTERVAL_ONLY':
      if (!startTime || !endTime) {
        return { available: false, reason: 'Assessment time interval not properly configured' };
      }

      const start = new Date(startTime);
      const end = new Date(endTime);

      if (now < start) {
        const timeUntilStart = Math.ceil((start - now) / 1000 / 60); // minutes
        return {
          available: false,
          reason: `Assessment starts in ${timeUntilStart} minutes`,
          timeLeft: timeUntilStart
        };
      }

      if (now > end) {
        return { available: false, reason: 'Assessment time window has ended' };
      }

      const timeLeft = Math.ceil((end - now) / 1000 / 60); // minutes
      return { available: true, timeLeft, hasIntervalLimit: true };

    case 'DURATION_ONLY':
      if (!durationMinutes) {
        return { available: false, reason: 'Assessment duration not configured' };
      }
      // Always available, but will have duration limit once started
      return { available: true, hasDurationLimit: true };

    case 'INTERVAL_AND_DURATION':
      if (!startTime || !endTime) {
        return { available: false, reason: 'Assessment time interval not properly configured' };
      }

      if (!durationMinutes) {
        return { available: false, reason: 'Assessment duration not configured' };
      }

      const intervalStart = new Date(startTime);
      const intervalEnd = new Date(endTime);

      if (now < intervalStart) {
        const timeUntilStart = Math.ceil((intervalStart - now) / 1000 / 60); // minutes
        return {
          available: false,
          reason: `Assessment starts in ${timeUntilStart} minutes`,
          timeLeft: timeUntilStart
        };
      }

      if (now > intervalEnd) {
        return { available: false, reason: 'Assessment time window has ended' };
      }

      const intervalTimeLeft = Math.ceil((intervalEnd - now) / 1000 / 60); // minutes
      return {
        available: true,
        timeLeft: intervalTimeLeft,
        hasIntervalLimit: true,
        hasDurationLimit: true
      };

    default:
      return { available: false, reason: 'Invalid assessment time type' };
  }
};

/**
 * Calculate session time limits based on assessment settings
 * @param {Object} assessment - Assessment object
 * @param {Date} sessionStartTime - When the session started
 * @returns {Object} - { timeUpAt: Date, durationMinutes: number }
 */
const calculateSessionTimeLimit = (assessment, sessionStartTime) => {
  const { timeType, endTime, durationMinutes } = assessment;
  const startTime = new Date(sessionStartTime);

  let sessionDuration = durationMinutes;
  let timeUpAt;

  switch (timeType) {
    case 'OPEN':
      // No time limit for open assessments
      return { timeUpAt: null, durationMinutes: null };

    case 'INTERVAL_ONLY':
      // Only interval limit applies, no individual duration
      const intervalEnd = new Date(endTime);
      timeUpAt = intervalEnd;
      sessionDuration = Math.ceil((timeUpAt - startTime) / 1000 / 60);
      break;

    case 'DURATION_ONLY':
      // Only individual duration applies
      if (!durationMinutes) {
        return { timeUpAt: null, durationMinutes: null };
      }
      timeUpAt = new Date(startTime.getTime() + durationMinutes * 60 * 1000);
      sessionDuration = durationMinutes;
      break;

    case 'INTERVAL_AND_DURATION':
      // Both interval and duration limits apply - use the shorter one
      const intervalEndTime = new Date(endTime);
      const durationEndTime = new Date(startTime.getTime() + durationMinutes * 60 * 1000);

      timeUpAt = durationEndTime < intervalEndTime ? durationEndTime : intervalEndTime;
      sessionDuration = Math.ceil((timeUpAt - startTime) / 1000 / 60);
      break;

    default:
      return { timeUpAt: null, durationMinutes: null };
  }

  return { timeUpAt, durationMinutes: sessionDuration };
};

/**
 * Check if a session is still valid (not expired)
 * @param {Object} session - UserAssessmentSession object
 * @returns {Object} - { valid: boolean, reason?: string, timeLeft?: number }
 */
const checkSessionValidity = (session) => {
  const now = new Date();

  if (session.status !== 'IN_PROGRESS') {
    return { valid: false, reason: `Session is ${session.status.toLowerCase()}` };
  }

  if (session.timeUpAt && now >= new Date(session.timeUpAt)) {
    return { valid: false, reason: 'Session time has expired' };
  }

  if (session.timeUpAt) {
    const timeLeft = Math.ceil((new Date(session.timeUpAt) - now) / 1000 / 60);
    return { valid: true, timeLeft };
  }

  return { valid: true };
};

/**
 * Format time duration for display
 * @param {number} minutes - Duration in minutes
 * @returns {string} - Formatted duration (e.g., "2h 30m", "45m")
 */
const formatDuration = (minutes) => {
  if (!minutes) return 'No time limit';

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours > 0) {
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }

  return `${mins}m`;
};

/**
 * Get time remaining in a readable format
 * @param {Date} endTime - When time expires
 * @returns {Object} - { timeLeft: number, formatted: string, expired: boolean }
 */
const getTimeRemaining = (endTime) => {
  if (!endTime) {
    return { timeLeft: null, formatted: 'No time limit', expired: false };
  }

  const now = new Date();
  const timeLeftMs = new Date(endTime) - now;

  if (timeLeftMs <= 0) {
    return { timeLeft: 0, formatted: 'Time expired', expired: true };
  }

  const timeLeftMinutes = Math.ceil(timeLeftMs / 1000 / 60);

  return {
    timeLeft: timeLeftMinutes,
    formatted: formatDuration(timeLeftMinutes),
    expired: false
  };
};

module.exports = {
  checkAssessmentAvailability,
  calculateSessionTimeLimit,
  checkSessionValidity,
  formatDuration,
  getTimeRemaining
};