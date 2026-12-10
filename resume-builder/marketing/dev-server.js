// `npm start` only: serve the static marketing pages (/pricing, /faq, ...) the
// same way Cloudflare Pages serves build/pricing.html at /pricing. Without this
// the dev server sends those URLs to the React app, which shows its 404 page.
// Pages render on each request, so edits under marketing/ show on reload.
const path = require('path');

const MARKETING_DIR = __dirname;

const freshRequire = (file) => {
  for (const key of Object.keys(require.cache)) {
    if (key.startsWith(MARKETING_DIR)) delete require.cache[key];
  }
  return require(file);
};

function marketingPagesMiddleware(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const urlPath = req.path.replace(/\.html$/, '').replace(/(.)\/$/, '$1');
  let pages;
  let renderPage;
  try {
    pages = freshRequire(path.join(MARKETING_DIR, 'pages'));
    ({ renderPage } = require(path.join(MARKETING_DIR, 'layout')));
  } catch (err) {
    return next(err);
  }
  const page = pages.find((p) => p.path === urlPath);
  if (!page) return next();
  res.type('html').send(renderPage(page));
}

module.exports = { marketingPagesMiddleware };
