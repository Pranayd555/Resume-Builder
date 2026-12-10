// Brand and contact details used in emails. Same values as the frontend's
// src/constants/brand.js. Env-based values are read on each call, so they
// work whenever dotenv runs.
const BRAND_NAME = 'Presmistique';
const PRODUCT_NAME = 'Presmistique - AI Resume Builder';
// AI tokens every new account starts with (routes/auth.js, config/passport.js).
const SIGNUP_TOKENS = 5;

const supportEmail = () => process.env.SUPPORT_EMAIL || 'presmistique@gmail.com';
const siteUrl = () => (process.env.CLIENT_URL || 'https://presmistique.in').replace(/\/+$/, '');

module.exports = { BRAND_NAME, PRODUCT_NAME, SIGNUP_TOKENS, supportEmail, siteUrl };
