// Content of every email the app sends. Each function returns
// { subject, html, text }. The look lives in emailLayout.js.

const { BRAND_NAME, SIGNUP_TOKENS, supportEmail, siteUrl } = require('../config/brand');
const L = require('./emailLayout');

const CATEGORY_LABELS = {
  general: 'General question',
  technical: 'Technical help',
  billing: 'Billing',
  feature: 'Feature request',
  bug: 'Bug report',
  partnership: 'Partnership',
};

const category = (c) => CATEGORY_LABELS[c] || String(c || 'General question');
const firstName = (name, email) =>
  String(name || '').trim().split(/\s+/)[0] || String(email || '').split('@')[0] || 'there';

function build(subject, opts) {
  const html = L.layout(opts);
  return { subject, html, text: L.toText(html) };
}

// ---- Account ----

function welcome({ name }) {
  return build(`Welcome to ${BRAND_NAME}`, {
    eyebrow: 'Welcome aboard',
    title: 'Your account is ready.',
    highlight: 'ready',
    preheader: `Your ${SIGNUP_TOKENS} free AI tokens are already in your account.`,
    body: [
      L.p(`Hi ${name}, thanks for joining ${BRAND_NAME}. Building, editing and downloading your resume is free: no watermark, and no paywall when you hit download.`),
      L.stat(`${SIGNUP_TOKENS} free AI tokens`, 'Already in your account. 1 token is 1 AI action, and tokens never expire.'),
      L.button(`${siteUrl()}/dashboard`, 'Build my resume'),
      L.h2('What you can do'),
      L.features([
        ['Pick a template', 'ATS-friendly templates, all free to use and download as PDF.'],
        ['Import your old resume', 'Upload a PDF or Word file and we fill in the form for you.'],
        ['Rewrite with AI', 'Turn duties into results: what you built, shipped and improved.'],
        ['Check against a job', 'Paste a job post and get an ATS score out of 100, with the keywords you are missing.'],
        ['Use your own Gemini key', 'Add your own Google Gemini API key and AI actions don\'t use tokens.'],
      ]),
    ],
    reason: `You're getting this email because you created a ${BRAND_NAME} account.`,
  });
}

function passwordResetOtp({ name, otp, expiryMinutes = 10 }) {
  return build(`Your ${BRAND_NAME} password reset code`, {
    eyebrow: 'Password reset',
    title: 'Reset your password.',
    highlight: 'password',
    preheader: `Your reset code expires in ${expiryMinutes} minutes.`,
    body: [
      L.p(`Hi ${firstName(name)}, use this code to reset your ${BRAND_NAME} password.`),
      L.code(otp, 'Reset code'),
      L.p(`The code expires in ${expiryMinutes} minutes. Never share it with anyone, including us.`, { muted: true, small: true }),
      L.note('If you didn\'t ask to reset your password, you can ignore this email. Your password stays the same.', 'info'),
    ],
    reason: 'You\'re getting this email because someone asked to reset the password for this address.',
  });
}

function verificationOtp({ name, otp, expiryMinutes = 10, type = 'registration' }) {
  if (type === 'email-change') {
    return build('Confirm your new email address', {
      eyebrow: 'Email change',
      title: 'Confirm your new email.',
      highlight: 'new email',
      preheader: `Your code expires in ${expiryMinutes} minutes.`,
      body: [
        L.p(`Hi ${firstName(name)}, enter this code in ${BRAND_NAME} to make this your new account email.`),
        L.code(otp, 'Verification code'),
        L.p(`The code expires in ${expiryMinutes} minutes. Once it's confirmed, all account emails go to this address.`, { muted: true, small: true }),
        L.note(`Someone may be trying to change your account email. Change your password and write to us at ${supportEmail()}.`, 'warning', 'Didn\'t ask for this?'),
      ],
      reason: `You're getting this email because this address was added to a ${BRAND_NAME} account.`,
    });
  }
  return build(`Verify your email for ${BRAND_NAME}`, {
    eyebrow: 'One step left',
    title: 'Verify your email.',
    highlight: 'email',
    preheader: `Your code expires in ${expiryMinutes} minutes.`,
    body: [
      L.p(`Hi ${firstName(name)}, enter this code in ${BRAND_NAME} to verify your email address.`),
      L.code(otp, 'Verification code'),
      L.p(`The code expires in ${expiryMinutes} minutes.`, { muted: true, small: true }),
      L.note('If you didn\'t sign up, you can ignore this email.', 'info'),
    ],
    reason: `You're getting this email because this address was used to sign up for ${BRAND_NAME}.`,
  });
}

function verificationLink({ name, url }) {
  return build('Verify your email address', {
    eyebrow: 'One step left',
    title: 'Verify your email.',
    highlight: 'email',
    preheader: 'The link expires in 24 hours.',
    body: [
      L.p(`Hi ${firstName(name)}, confirm this is your email address to finish setting up your ${BRAND_NAME} account.`),
      L.button(url, 'Verify my email'),
      L.rich(['Button not working? Paste this link into your browser: ', L.link(url)], { muted: true, small: true }),
      L.p('The link expires in 24 hours.', { muted: true, small: true }),
      L.note('If you didn\'t sign up, you can ignore this email.', 'info'),
    ],
    reason: `You're getting this email because this address was used to sign up for ${BRAND_NAME}.`,
  });
}

// ---- Payments ----

function paymentReceipt({ name, transactionId, paymentId, amount, tokensAdded, paymentMethod, paymentDate }) {
  return build(`Payment received: ${tokensAdded} AI tokens added`, {
    eyebrow: 'Receipt',
    title: 'Payment received.',
    highlight: 'received',
    preheader: `${tokensAdded} AI tokens are now in your account.`,
    body: [
      L.p(`Hi ${firstName(name)}, thanks for your purchase. Your tokens are in your account and ready to use.`),
      L.stat(`+${tokensAdded} AI tokens`, '1 token is 1 AI action. Tokens never expire.'),
      L.label('Payment details'),
      L.details([
        ['Amount paid', `₹${amount}`],
        ['Receipt no.', transactionId],
        ['Payment ID', paymentId],
        ['Method', paymentMethod],
        ['Date', paymentDate],
        ['Status', 'Paid'],
      ]),
      L.button(`${siteUrl()}/dashboard`, 'Use my tokens'),
      L.p('If an AI action fails, its token goes back to your balance. Tokens are not refundable once used.', { muted: true, small: true }),
    ],
    reason: 'Keep this email as your receipt.',
  });
}

function refundCompleted({ name, transactionId, orderId, refundAmount, refundId, processedDate, feeNote }) {
  return build('Your refund has been processed', {
    eyebrow: 'Refund',
    title: 'Your refund is on its way.',
    highlight: 'on its way',
    preheader: `₹${refundAmount} is being returned to your original payment method.`,
    body: [
      L.p(`Hi ${firstName(name)}, we've processed your refund. The money goes back to the payment method you used.`),
      L.stat(`₹${refundAmount}`, 'Usually reaches your account in 5 to 7 working days, depending on your bank.'),
      L.label('Refund details'),
      L.details([
        ['Refund ID', refundId],
        ['Receipt no.', transactionId],
        ['Order ID', orderId],
        ['Processed', processedDate],
        ['Status', 'Refunded'],
      ]),
      feeNote ? L.note(feeNote, 'info') : '',
      L.p('Your bank will confirm when the money arrives. If it hasn\'t after 7 working days, write to us with your Refund ID.', { muted: true, small: true }),
    ],
    reason: 'Keep this email for your records.',
  });
}

function bonusTokens({ name, tokensAdded, newTokenBalance, reason, dateAdded }) {
  return build(`${tokensAdded} bonus AI tokens added to your account`, {
    eyebrow: 'Bonus tokens',
    title: 'A little extra, on us.',
    highlight: 'on us',
    preheader: `${tokensAdded} bonus AI tokens are now in your account.`,
    body: [
      L.p(`Hi ${firstName(name)}, we've added bonus AI tokens to your account.`),
      L.stat(`+${tokensAdded} AI tokens`, `Your balance is now ${newTokenBalance} tokens.`),
      reason ? L.message(reason, 'Why') : '',
      L.details([['Added on', dateAdded]]),
      L.button(`${siteUrl()}/dashboard`, 'Use my tokens'),
    ],
    reason: `You're getting this email because tokens were added to your ${BRAND_NAME} account.`,
  });
}

// ---- Support ----

function contactAutoReply({ name, subject, category: cat }) {
  return build('We got your message', {
    eyebrow: 'Support',
    title: 'We got your message.',
    highlight: 'got',
    preheader: 'We usually reply within 48 hours on working days.',
    body: [
      L.p(`Hi ${firstName(name)}, thanks for writing to us. A real person will read your message and reply to this email address, usually within 48 hours on working days.`),
      L.details([
        ['Subject', subject],
        ['Topic', category(cat)],
      ]),
      L.button(`${siteUrl()}/faq`, 'Browse the FAQ'),
    ],
    reason: `You're getting this email because you contacted ${BRAND_NAME} support.`,
  });
}

function contactResponse({ name, subject, response }) {
  return build(`Re: ${subject}`, {
    eyebrow: 'Support',
    title: 'We replied to your message.',
    highlight: 'replied',
    preheader: String(response || '').slice(0, 120),
    body: [
      L.p(`Hi ${firstName(name)}, here's our reply about "${subject}".`),
      L.message(response),
      L.p(`The ${BRAND_NAME} team`, { muted: true }),
      L.p('Still need help? Reply to this email and we\'ll pick it up.', { muted: true, small: true }),
    ],
    reason: `You're getting this email because you contacted ${BRAND_NAME} support.`,
  });
}

// ---- Internal (to the admin inbox) ----

function adminContact({ name, email, subject, message, category: cat, createdAt, contactId }) {
  const site = siteUrl();
  return build(`New message: ${subject}`, {
    admin: true,
    eyebrow: 'Admin · Contact form',
    title: subject,
    preheader: `${name} (${email}) wrote in.`,
    body: [
      L.details([
        ['From', name],
        ['Email', email],
        cat ? ['Topic', category(cat)] : null,
        ['Received', createdAt],
        contactId ? ['ID', contactId] : null,
      ]),
      L.message(message, 'Message'),
      contactId ? L.button(`${site}/admin/contacts`, 'Open in admin') : L.button(`mailto:${email}`, 'Reply by email'),
    ],
    reason: `Sent by ${BRAND_NAME} when someone uses the contact form.`,
  });
}

function adminFeedback({ name, email, subject, message, rating, createdAt, feedbackId }) {
  const stars = '★'.repeat(rating) + '☆'.repeat(Math.max(0, 5 - rating));
  const tone = rating <= 2 ? 'danger' : rating <= 3 ? 'warning' : 'success';
  return build(`New feedback (${rating}/5): ${subject}`, {
    admin: true,
    eyebrow: 'Admin · Feedback',
    title: subject,
    preheader: `${rating}/5 from ${name}`,
    body: [
      L.note(`${stars}  ${rating} out of 5`, tone, rating <= 2 ? 'Low rating: worth a reply' : 'Rating'),
      L.details([
        ['From', name],
        ['Email', email],
        ['Received', createdAt],
        ['ID', feedbackId],
      ]),
      L.message(message, 'Feedback'),
      L.button(`${siteUrl()}/admin/feedback`, 'Open in admin'),
    ],
    reason: `Sent by ${BRAND_NAME} when a signed-in user sends feedback.`,
  });
}

function adminPaymentError({ type, userEmail, userId, error, requestData, timestamp }) {
  return build(`Payment error: ${type} (${userEmail})`, {
    admin: true,
    eyebrow: 'Admin · Payment error',
    title: 'A payment needs checking.',
    highlight: 'checking',
    preheader: `${type} for ${userEmail}`,
    body: [
      L.note(String(error), 'danger', type),
      L.details([
        ['User', userEmail],
        ['User ID', userId],
        ['When', timestamp],
        ['Environment', process.env.NODE_ENV || 'development'],
      ]),
      L.label('Request data'),
      L.pre(JSON.stringify(requestData ?? {}, null, 2)),
      L.note('Check the payment in Razorpay. If it went through, add the tokens to this user from the admin panel.', 'warning', 'What to do'),
    ],
    reason: `Sent by ${BRAND_NAME} when adding tokens after a payment fails.`,
  });
}

module.exports = {
  welcome, passwordResetOtp, verificationOtp, verificationLink,
  paymentReceipt, refundCompleted, bonusTokens,
  contactAutoReply, contactResponse,
  adminContact, adminFeedback, adminPaymentError,
};
