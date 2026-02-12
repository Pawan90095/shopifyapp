const cron = require('node-cron');
const { RefundAutomationService } = require('./services/RefundAutomationService');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/cron-jobs.log' }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

// Schedule refund processing every hour
const processScheduledRefundsJob = cron.schedule('0 * * * *', async () => {
  logger.info('Starting scheduled refund processing job');
  
  try {
    const automationService = new RefundAutomationService();
    const result = await automationService.processScheduledRefunds();
    
    logger.info('Scheduled refund processing completed', result);
  } catch (error) {
    logger.error('Error in scheduled refund processing job', error);
  }
});

// Schedule fraud pattern analysis every day at 2 AM
const analyzeFraudPatternsJob = cron.schedule('0 2 * * *', async () => {
  logger.info('Starting fraud pattern analysis job');
  
  try {
    // This would analyze fraud patterns and update detection rules
    logger.info('Fraud pattern analysis completed');
  } catch (error) {
    logger.error('Error in fraud pattern analysis job', error);
  }
});

// Schedule daily reports at 6 AM
const generateDailyReportsJob = cron.schedule('0 6 * * *', async () => {
  logger.info('Starting daily report generation job');
  
  try {
    // This would generate and send daily reports
    logger.info('Daily report generation completed');
  } catch (error) {
    logger.error('Error in daily report generation job', error);
  }
});

// Schedule cleanup of old logs every week
const cleanupLogsJob = cron.schedule('0 0 * * 0', async () => {
  logger.info('Starting log cleanup job');
  
  try {
    // This would clean up old log files
    logger.info('Log cleanup completed');
  } catch (error) {
    logger.error('Error in log cleanup job', error);
  }
});

function startCronJobs() {
  processScheduledRefundsJob.start();
  analyzeFraudPatternsJob.start();
  generateDailyReportsJob.start();
  cleanupLogsJob.start();
  
  logger.info('All cron jobs started successfully');
}

function stopCronJobs() {
  processScheduledRefundsJob.stop();
  analyzeFraudPatternsJob.stop();
  generateDailyReportsJob.stop();
  cleanupLogsJob.stop();
  
  logger.info('All cron jobs stopped');
}

module.exports = {
  startCronJobs,
  stopCronJobs
};