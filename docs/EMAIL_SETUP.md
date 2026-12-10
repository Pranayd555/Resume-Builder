# Email Service Setup Guide

## Overview

The Resume Builder backend includes a comprehensive email service that supports:
- Welcome emails for new users
- Sign-up, email-change and password-reset codes (OTP)
- Payment receipts, refunds and bonus tokens
- Contact form auto-replies and support replies
- Admin notifications (contact form, feedback, payment errors)
- Multiple email providers (Gmail, Outlook, Custom SMTP)

## Email Configuration

### 1. Environment Variables

Add these variables to your `.env` file:

```bash
# Basic Email Configuration
EMAIL_SERVICE=gmail                     # gmail, outlook, hotmail, or smtp
EMAIL_USER=your-email@gmail.com        # Your email address
EMAIL_PASS=your-app-password           # App password (NOT your regular password)

# Optional Configuration
EMAIL_FROM_NAME=Resume Builder         # Display name for emails
EMAIL_HOST=smtp.gmail.com             # SMTP host (for custom SMTP)
EMAIL_PORT=587                        # SMTP port (587 for TLS, 465 for SSL)
EMAIL_SECURE=false                    # true for SSL (port 465), false for TLS (port 587)
SUPPORT_EMAIL=presmistique@gmail.com  # Shown in every email footer (this is also the default)
ADMIN_EMAIL=you@example.com           # Where admin notifications go (falls back to SUPPORT_EMAIL)
CLIENT_URL=https://presmistique.in    # Links and the logo in emails
```

### 2. Provider-Specific Setup

#### Gmail Setup
1. **Enable 2-Factor Authentication** on your Google account
2. **Generate App Password**:
   - Go to Google Account Settings → Security → App passwords
   - Select "Mail" and generate a password
   - Use this password as `EMAIL_PASS`

```bash
EMAIL_SERVICE=gmail
EMAIL_USER=yourapp@gmail.com
EMAIL_PASS=abcd-efgh-ijkl-mnop  # 16-character app password
```

#### Outlook/Hotmail Setup

**For Personal Outlook.com/Hotmail accounts:**
1. **Enable 2-Factor Authentication** on your Microsoft account
2. **Generate App Password**:
   - Go to [Microsoft Account Security](https://account.microsoft.com/security)
   - Sign in to your account
   - Click "Advanced security options"
   - Under "App passwords" section, click "Create a new app password"
   - Give it a name (e.g., "Resume Builder App")
   - Copy the generated password
   - Use this password as `EMAIL_PASS`

```bash
EMAIL_SERVICE=outlook
EMAIL_USER=yourapp@outlook.com
EMAIL_PASS=your-16-character-app-password
```

**For Office 365/Microsoft 365 accounts:**
1. **Enable 2-Factor Authentication** on your Microsoft account
2. **Generate App Password** (if available):
   - Go to [Microsoft 365 Security](https://mysignins.microsoft.com/security-info)
   - Click "Add sign-in method" → "App password"
   - Follow the prompts to create an app password
   - Use this password as `EMAIL_PASS`

```bash
EMAIL_SERVICE=outlook365
EMAIL_USER=yourapp@company.com
EMAIL_PASS=your-app-password
```

**Important Notes for Outlook:**
- Microsoft is gradually phasing out app passwords in favor of OAuth2
- Some organizations may have app passwords disabled by policy
- If app passwords don't work, contact your IT administrator
- For modern authentication, consider using OAuth2 (see Advanced Configuration)

#### Custom SMTP Setup
For other email providers or custom SMTP servers:

```bash
EMAIL_SERVICE=smtp
EMAIL_HOST=smtp.yourdomain.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=noreply@yourdomain.com
EMAIL_PASS=your-smtp-password
```

## Email Templates

All emails share one design that matches the website: the night header with
the highlighter accent, a paper card, and a footer with the support address.

- `backend/utils/emailLayout.js`: the shared page and building blocks
  (paragraph, button, one-time code, details table, note, message). Blocks
  escape text, so user input can't inject HTML. Supports dark mode in Apple
  Mail and Outlook.com.
- `backend/utils/emailTemplates.js`: the content of each email. Each
  function returns `{ subject, html, text }`; the plain-text part is made
  from the HTML.
- `backend/utils/emailSamples.js`: sample data for each email, used by the
  test endpoint below.

To add an email, add a function to `emailTemplates.js`, a sample to
`emailSamples.js`, and send it with `emailService.send(to, templates.yourEmail({...}))`.

## Testing Email Service

### 1. Test Connection
```bash
GET /api/email-test/connection
Authorization: Bearer <admin-token>
```

### 2. Send Test Email
```bash
POST /api/email-test/send
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "type": "welcome",
  "email": "test@example.com"
}
```

Available test types (one per email, filled with sample data):
`welcome`, `passwordResetOtp`, `verificationOtp`, `emailChangeOtp`,
`verificationLink`, `paymentReceipt`, `refundCompleted`, `bonusTokens`,
`contactAutoReply`, `contactResponse`, `adminContact`, `adminFeedback`,
`adminPaymentError`.

## API Endpoints

### Email-Related Endpoints

#### Authentication
- `POST /api/auth/forgot-password-otp-verification` - Send password reset code
- `POST /api/auth/send-verification` - Send email verification
- `POST /api/auth/verify-email/:token` - Verify email address
- `POST /api/auth/contact` - Contact form submission

#### Automatic Emails
- **Registration**: verification code, then welcome email
- **Payments**: receipt after a successful payment, email when a refund completes

## Troubleshooting

### Common Issues

#### 1. "Authentication Failed"
- **Gmail**: Ensure 2FA is enabled and you're using an App Password
- **Outlook Personal**: Ensure 2FA is enabled and you're using an App Password
- **Outlook 365**: Try both `outlook` and `outlook365` services. Check if app passwords are enabled by your organization
- **Custom SMTP**: Verify credentials and server settings

#### 1a. Outlook-Specific Authentication Issues
- **"Invalid login"**: Double-check your app password (16 characters, no spaces)
- **"Access denied"**: Your organization may have disabled app passwords. Contact IT support
- **"Connection timeout"**: Try switching from `outlook` to `outlook365` service or vice versa
- **"Security defaults"**: Microsoft Security Defaults may block app passwords. Use OAuth2 instead

#### 2. "Connection Refused"
- Check `EMAIL_HOST` and `EMAIL_PORT` settings
- Verify firewall/network restrictions
- Try different ports (587 for TLS, 465 for SSL)

#### 3. "Email Not Sent"
- Check email service logs in console
- Test with simple email providers first (Gmail)

### Debug Mode

Enable detailed logging by setting:
```bash
NODE_ENV=development
```

### Testing Locally

1. **Use Gmail** for initial testing (easier setup)
2. **Test connection** first using the test endpoint
3. **Send test emails** to verify templates work
4. **Check spam folders** for test emails

## Security Considerations

### Email Security
- **Never commit email passwords** to version control
- **Use environment variables** for all sensitive data
- **Use App Passwords** instead of regular passwords
- **Enable 2FA** on email accounts

### Rate Limiting
- Email endpoints have rate limiting enabled
- Prevent abuse with authentication requirements
- Monitor email sending patterns

## Production Deployment

### Recommended Settings
Production values live in `/opt/presmistique/api.env` on the VPS (see [DEPLOYMENT.md](DEPLOYMENT.md));
apply changes with `docker compose up -d --force-recreate api`.
```bash
# Production email configuration
EMAIL_SERVICE=gmail
EMAIL_USER=presmistique@gmail.com
EMAIL_FROM_NAME=Presmistique - AI Resume Builder
SUPPORT_EMAIL=presmistique@gmail.com
```

### Monitoring
- Monitor email delivery rates
- Set up alerts for failed email deliveries
- Track email performance metrics

## Advanced Configuration

### Multiple Email Providers
- Configure different providers for different email types
- Implement failover mechanisms
- Use dedicated transactional email services for high volume

### OAuth2 Support for Outlook (Modern Authentication)

For organizations that have disabled app passwords, you can implement OAuth2 authentication. Add this to your `emailService.js`:

```javascript
// OAuth2 configuration for Outlook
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
```

Required environment variables for OAuth2:
```bash
EMAIL_SERVICE=outlook-oauth2
EMAIL_USER=yourapp@company.com
OUTLOOK_CLIENT_ID=your-client-id
OUTLOOK_CLIENT_SECRET=your-client-secret
OUTLOOK_REFRESH_TOKEN=your-refresh-token
OUTLOOK_ACCESS_TOKEN=your-access-token
```

**Note**: OAuth2 setup requires registering your application with Microsoft Azure AD and obtaining the necessary tokens. This is recommended for production environments with strict security requirements.

## Support

For issues with email setup:
1. Check the console logs for detailed error messages
2. Verify environment variables are set correctly
3. Test with the provided test endpoints
4. Ensure email provider settings are correct

## Example Complete Configuration

```bash
# backend/.env locally, /opt/presmistique/api.env in production
EMAIL_SERVICE=gmail
EMAIL_USER=presmistique@gmail.com
EMAIL_PASS=<16-character app password>
EMAIL_FROM_NAME=Presmistique - AI Resume Builder
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
SUPPORT_EMAIL=presmistique@gmail.com
CLIENT_URL=https://presmistique.in
```

This configuration will enable all email features with professional branding and proper delivery. 