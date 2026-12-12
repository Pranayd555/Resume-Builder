// Sample data for every email in emailTemplates.js. Used by the admin
// "send test email" route, so each design can be checked in a real inbox.

const now = () => new Date().toLocaleString('en-IN', {
  timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
}) + ' IST';

const SAMPLES = {
  welcome: () => ({ name: 'Asha' }),
  passwordResetOtp: () => ({ name: 'Asha Verma', otp: '482913' }),
  verificationOtp: () => ({ name: 'Asha Verma', otp: '730154', expiryMinutes: 10, type: 'registration' }),
  emailChangeOtp: () => ({ name: 'Asha Verma', otp: '205871', expiryMinutes: 10, type: 'email-change' }),
  verificationLink: () => ({ name: 'Asha Verma', url: 'https://presmistique.in/verify-email/sample-token' }),
  paymentReceipt: () => ({
    name: 'Asha', transactionId: 'PRS-2026-000123', paymentId: 'pay_SampleId12345',
    amount: '199', tokensAdded: '60', paymentMethod: 'Razorpay (upi)', paymentDate: now(),
  }),
  refundCompleted: () => ({
    name: 'Asha', transactionId: 'PRS-2026-000123', orderId: 'order_SampleId12345', refundAmount: '195',
    refundId: 'rfnd_SampleId12345', processedDate: now(),
    feeNote: "The payment provider's processing charge of ₹4 is not refundable, so it isn't included.",
  }),
  bonusTokens: () => ({ name: 'Asha', tokensAdded: '10', newTokenBalance: '15', reason: 'Thanks for reporting the PDF spacing bug.', dateAdded: '10 Dec 2026' }),
  contactAutoReply: () => ({ name: 'Asha Verma', subject: 'Cannot download my PDF', category: 'technical' }),
  contactResponse: () => ({
    name: 'Asha Verma', subject: 'Cannot download my PDF',
    response: 'Thanks for the details. We found the problem and fixed it.\n\nPlease try the download again and let us know if it still fails.',
  }),
  adminContact: () => ({
    contactId: '6758a1b2c3d4e5f601234567', name: 'Asha Verma', email: 'asha@example.com', subject: 'Cannot download my PDF',
    message: 'Hi,\nThe download button spins and nothing happens.\nChrome on Windows.', category: 'technical', createdAt: now(),
  }),
  adminFeedback: () => ({
    name: 'Asha Verma', email: 'asha@example.com', subject: 'Love the ATS checker', rating: 2,
    message: 'The score helped, but the keyword list was hard to read on my phone.', createdAt: now(), feedbackId: '6758a1b2c3d4e5f607654321',
  }),
  adminPaymentError: () => ({
    type: 'TOKEN_ADDITION_FAILED', userEmail: 'asha@example.com', userId: '6758a1b2c3d4e5f600000001',
    error: 'Payment not found', requestData: { tokens: 60, paymentId: 'pay_SampleId12345', amount: 199 }, timestamp: now(),
  }),
};

// emailChangeOtp is the email-change wording of verificationOtp.
const TEMPLATE_FOR = { emailChangeOtp: 'verificationOtp' };

module.exports = { SAMPLES, TEMPLATE_FOR };
