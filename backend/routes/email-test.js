const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const emailService = require('../utils/emailService');
const logger = require('../utils/logger');
const templates = require('../utils/emailTemplates');
const { SAMPLES, TEMPLATE_FOR } = require('../utils/emailSamples');

const router = express.Router();

// @desc    Test email service connection
// @route   GET /api/email-test/connection
// @access  Private (Admin only)
router.get('/connection', protect, authorize('admin'), async (req, res) => {
  try {
    const result = await emailService.testConnection();
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    logger.error('Email connection test error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to test email connection'
    });
  }
});


// @desc    Send a test copy of any email, filled with sample data
// @route   POST /api/email-test/send   body: { type, email }
// @access  Private (Admin only)
router.post('/send', protect, authorize('admin'), async (req, res) => {
  try {
    const { type, email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, error: 'Email address is required' });
    }
    if (!Object.prototype.hasOwnProperty.call(SAMPLES, type)) {
      return res.status(400).json({
        success: false,
        error: `Invalid email type. Available types: ${Object.keys(SAMPLES).join(', ')}`
      });
    }

    const build = templates[TEMPLATE_FOR[type] || type];
    const result = await emailService.send(email, build(SAMPLES[type]()));
    if (!result.success) {
      return res.status(502).json({ success: false, error: result.error || 'Email was not sent' });
    }

    logger.info(`Test email sent: ${type} to ${email} by admin ${req.user.email}`);
    res.json({ success: true, message: `Test ${type} email sent to ${email}` });
  } catch (error) {
    logger.error('Send test email error:', error);
    res.status(500).json({ success: false, error: 'Failed to send test email' });
  }
});

module.exports = router; 