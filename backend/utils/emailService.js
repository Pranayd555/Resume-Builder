const nodemailer = require('nodemailer');
const logger = require('./logger');
const templates = require('./emailTemplates');
const { toText } = require('./emailLayout');
const { PRODUCT_NAME, supportEmail } = require('../config/brand');

/** "10 Dec 2026, 4:05 pm IST" */
function istDate(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value ?? '');
  return `${d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })} IST`;
}

class EmailService {
  constructor() {
    this.transporter = null;
    // Await this promise in sendEmail so OAuth/registration never race ahead of SMTP init
    this._initPromise = this.initialize();
  }

  async initialize() {
    try {
      const config = this.getEmailConfig();
      this.transporter = nodemailer.createTransport(config);

      // Verify connection
      await this.transporter.verify();
      logger.info('Email service initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize email service:', error);
      // Don't throw error to prevent app from crashing
      // Email functionality will be disabled
    }
  }

  getEmailConfig() {
    const service = process.env.EMAIL_SERVICE?.toLowerCase();

    switch (service) {
      case 'gmail':
        return {
          service: 'gmail',
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
          }
        };

      case 'outlook':
      case 'hotmail':
        return {
          service: 'hotmail',
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
          }
        };

      case 'outlook365':
        return {
          host: 'smtp-mail.outlook.com',
          port: 587,
          secure: false,
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
          },
          tls: {
            ciphers: 'SSLv3'
          }
        };

      case 'outlook-oauth2':
        return {
          service: 'outlook',
          auth: {
            type: 'OAuth2',
            user: process.env.EMAIL_USER,
            clientId: process.env.OUTLOOK_CLIENT_ID,
            clientSecret: process.env.OUTLOOK_CLIENT_SECRET,
            refreshToken: process.env.OUTLOOK_REFRESH_TOKEN,
            accessToken: process.env.OUTLOOK_ACCESS_TOKEN
          }
        };

      case 'smtp':
      default:
        return {
          host: process.env.EMAIL_HOST || 'smtp.gmail.com',
          port: parseInt(process.env.EMAIL_PORT) || 587,
          secure: process.env.EMAIL_SECURE === 'true', // true for 465, false for other ports
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
          }
        };
    }
  }

  async sendEmail(to, subject, htmlContent, textContent = null) {
    await this._initPromise;
    if (!this.transporter) {
      logger.error('Email service not initialized');
      return { success: false, error: 'Email service not available' };
    }

    try {
      const mailOptions = {
        from: {
          name: process.env.EMAIL_FROM_NAME || PRODUCT_NAME,
          address: process.env.EMAIL_USER
        },
        to,
        subject,
        html: htmlContent,
        text: textContent || toText(htmlContent)
      };

      const info = await this.transporter.sendMail(mailOptions);
      logger.info(`Email sent successfully to ${to}: ${info.messageId}`);
      return { success: true, messageId: info.messageId, info };
    } catch (error) {
      logger.error(`Failed to send email to ${to}:`, error);
      return { success: false, error: error.message };
    }
  }

  /** Send a built email ({ subject, html, text }). */
  send(to, email) {
    return this.sendEmail(to, email.subject, email.html, email.text);
  }

  /** Where internal notifications go. */
  adminInbox() {
    return process.env.ADMIN_EMAIL || process.env.SUPPORT_EMAIL || process.env.EMAIL_USER || supportEmail();
  }

  // Throws when sending fails, so sign-up flows can report it.
  async sendWelcomeEmail(email, name) {
    const displayName =
      (name && String(name).trim().split(/\s+/)[0]) || (email && email.split('@')[0]) || 'there';
    const result = await this.send(email, templates.welcome({ name: displayName }));
    if (!result || result.success === false) {
      const err = new Error(result?.error || 'Welcome email was not sent');
      logger.error(`Failed to send welcome email to ${email}:`, err.message);
      throw err;
    }
    logger.info(`Welcome email sent to ${email}`);
    return result;
  }

  async sendEmailVerification(email, name, verificationToken) {
    const url = `${process.env.CLIENT_URL}/verify-email/${verificationToken}`;
    const result = await this.send(email, templates.verificationLink({ name, url }));
    logger.info(`Email verification sent to ${email}`);
    return result;
  }

  async sendOtpEmail(email, { name, otp, type, expiryMinutes }) {
    const result = await this.send(email, templates.verificationOtp({ name, otp, type, expiryMinutes }));
    return result;
  }

  async sendPasswordResetOtp(email, name, otp) {
    const result = await this.send(email, templates.passwordResetOtp({ name, otp }));
    logger.info(`Password reset OTP email sent to ${email}`);
    return result;
  }

  async sendContactFormEmail(fromEmail, fromName, subject, message) {
    const result = await this.send(this.adminInbox(), templates.adminContact({
      name: fromName,
      email: fromEmail,
      subject,
      message,
      createdAt: istDate(new Date())
    }));
    logger.info(`Contact form email sent from ${fromEmail}`);
    return result;
  }

  async sendContactNotification({ contactId, name, email, subject, message, category, createdAt }) {
    const result = await this.send(this.adminInbox(), templates.adminContact({
      contactId: String(contactId),
      name,
      email,
      subject,
      message,
      category,
      createdAt: istDate(createdAt)
    }));
    logger.info(`Contact notification email sent for contact from ${email}`);
    return result;
  }

  async sendContactAutoReply({ name, email, subject, category }) {
    const result = await this.send(email, templates.contactAutoReply({ name, subject, category }));
    logger.info(`Contact auto-reply sent to ${email}`);
    return result;
  }

  // adminName is accepted for compatibility but not shown: replies are
  // signed by the team.
  async sendContactResponse({ name, email, subject, response }) {
    const result = await this.send(email, templates.contactResponse({ name, subject, response }));
    logger.info(`Contact response sent to ${email}`);
    return result;
  }

  async sendFeedbackNotification({ name, email, subject, message, rating, _id }) {
    const result = await this.send(this.adminInbox(), templates.adminFeedback({
      name,
      email,
      subject,
      message,
      rating: Math.min(5, Math.max(0, Number(rating) || 0)),
      createdAt: istDate(new Date()),
      feedbackId: _id?.toString() || 'N/A'
    }));
    logger.info(`Feedback notification email sent for feedback from ${email}`);
    return result;
  }

  async sendErrorNotification({ type, userEmail, userId, error, requestData, timestamp }) {
    try {
      const result = await this.send(this.adminInbox(), templates.adminPaymentError({
        type,
        userEmail,
        userId,
        error: error?.message || error,
        requestData,
        timestamp: istDate(timestamp || new Date())
      }));
      if (result.success) {
        logger.info(`Error notification sent to admin for ${type} - User: ${userEmail}`);
        return { success: true, message: 'Error notification sent successfully' };
      }
      logger.error(`Failed to send error notification: ${result.error}`);
      return { success: false, error: result.error };
    } catch (emailError) {
      logger.error('Failed to send error notification email:', emailError);
      return { success: false, error: emailError.message };
    }
  }

  async sendPaymentInvoice({ email, name, transactionId, paymentId, amount, tokensAdded, paymentMethod = 'Razorpay', paymentDate = null }) {
    try {
      const result = await this.send(email, templates.paymentReceipt({
        name,
        transactionId,
        paymentId,
        amount: Number(amount).toLocaleString('en-IN'),
        tokensAdded: Number(tokensAdded).toLocaleString('en-IN'),
        paymentMethod,
        paymentDate: istDate(paymentDate || new Date())
      }));
      if (!result.success) return result;
      logger.info(`Payment invoice sent to ${email} for transaction ${transactionId}`);
      return { success: true, message: 'Payment invoice sent successfully' };
    } catch (error) {
      logger.error(`Failed to send payment invoice to ${email}:`, error);
      return { success: false, error: error.message };
    }
  }

  async sendRefundCompletionEmail({ email, name, transactionId, orderId, refundAmount, refundId, processedDate, feeKept = 0 }) {
    try {
      const feeNote = feeKept > 0
        ? `The payment provider's processing charge of ₹${feeKept.toLocaleString('en-IN')} is not refundable, so it isn't included.`
        : '';
      const result = await this.send(email, templates.refundCompleted({
        name,
        transactionId,
        orderId,
        refundAmount: Number(refundAmount).toLocaleString('en-IN'),
        refundId,
        processedDate: processedDate instanceof Date ? istDate(processedDate) : processedDate,
        feeNote
      }));
      if (!result.success) return result;
      logger.info(`Refund completion email sent to ${email} for transaction ${transactionId}`);
      return { success: true, message: 'Refund completion email sent successfully' };
    } catch (error) {
      logger.error(`Failed to send refund completion email to ${email}:`, error);
      return { success: false, error: error.message };
    }
  }

  async sendBonusTokensEmail({ email, name, tokensAdded, newTokenBalance, reason, dateAdded }) {
    try {
      const result = await this.send(email, templates.bonusTokens({
        name,
        tokensAdded: Number(tokensAdded).toLocaleString('en-IN'),
        newTokenBalance: Number(newTokenBalance).toLocaleString('en-IN'),
        reason,
        dateAdded
      }));
      if (!result.success) return result;
      logger.info(`Bonus tokens email sent to ${email} for ${tokensAdded} tokens`);
      return { success: true, message: 'Bonus tokens email sent successfully' };
    } catch (error) {
      logger.error(`Failed to send bonus tokens email to ${email}:`, error);
      return { success: false, error: error.message };
    }
  }

  // Test email connection
  async testConnection() {
    try {
      if (!this.transporter) {
        throw new Error('Email service not initialized');
      }

      await this.transporter.verify();
      return { success: true, message: 'Email service is working' };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }
}

module.exports = new EmailService();