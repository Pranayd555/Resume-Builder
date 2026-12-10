// Every static marketing page, in site order. Used by build-static.js (the
// production build) and dev-server.js (`npm start`).
module.exports = [
  require('./features'),
  require('./pricing'),
  require('./templates'),
  require('./ats-resume-checker'),
  require('./import-resume'),
  require('./freshers'),
  require('./faq'),
  require('./about'),
  require('./guides/index'),
  ...require('./guides/index').GUIDES,
];
