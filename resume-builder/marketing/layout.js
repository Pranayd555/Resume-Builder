// Page shell for the static marketing pages: head tags, JSON-LD, header,
// footer and inline CSS. Pages are plain HTML so search engines and AI
// crawlers can read them without running JavaScript.
const { SITE_URL, BRAND_NAME, PRODUCT_NAME, SUPPORT_EMAIL } = require('./facts');

const esc = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

// Main navigation. Static pages are full page loads, so plain links.
const NAV = [
  { href: '/features', label: 'Features' },
  { href: '/templates', label: 'Templates' },
  { href: '/ats-resume-checker', label: 'ATS checker' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/faq', label: 'FAQ' },
];

const FOOTER_COLUMNS = [
  {
    heading: 'Product',
    links: [
      { href: '/features', label: 'Features' },
      { href: '/templates', label: 'Free resume templates' },
      { href: '/ats-resume-checker', label: 'ATS resume checker' },
      { href: '/import-resume', label: 'Import your resume' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/byok', label: 'Use your own AI key' },
    ],
  },
  {
    heading: 'Guides',
    links: [
      { href: '/guides/resume-format-for-freshers', label: 'Resume format for freshers' },
      { href: '/guides/ats-friendly-resume', label: 'ATS-friendly resume' },
      { href: '/guides/resume-vs-cv-vs-biodata', label: 'Resume vs CV vs biodata' },
      { href: '/resume-builder-for-freshers', label: 'Resume builder for freshers' },
      { href: '/guides', label: 'All guides' },
      { href: '/faq', label: 'FAQ' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { href: '/about', label: `About ${BRAND_NAME}` },
      { href: '/contact-us', label: 'Contact us' },
      { href: '/privacy-policy', label: 'Privacy policy' },
      { href: '/terms-conditions', label: 'Terms and conditions' },
      { href: '/cancellation-refunds', label: 'Cancellation and refunds' },
      { href: '/shipping', label: 'Shipping and delivery' },
    ],
  },
];

// Same values as src/styles/tokens.css (paper light, navy dark, night sections,
// highlighter) and the rules in docs/DESIGN.md, so static pages and the app
// look like one site.
const CSS = `
:root{--bg:#f7f4ee;--surface:#fdfbf7;--raised:#efe9df;--fg:#1f1b16;--muted:#5e554a;--faint:#70675c;--line:#e5ddd0;--line-strong:#d6ccbc;--accent:#2445a6;--accent-hover:#1c3889;--soft:#e9ecf4;--ok:#1f7a4d;--night:#0b1220;--night-2:#121b2e;--night-line:#222e48;--night-ink:#ecf0f7;--night-ink-2:#9ca8c0;--hl:#ffd43b;--brand:#0b1220;--brand-hover:#121b2e;--brand-fg:#fff;--mono:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;--ease:cubic-bezier(.22,1,.36,1)}
@media (prefers-color-scheme:dark){:root{--bg:#080c16;--surface:#101726;--raised:#182134;--fg:#ecf0f7;--muted:#a4afc4;--faint:#8491aa;--line:#24304a;--line-strong:#344260;--accent:#8aa4f0;--accent-hover:#a5baf5;--soft:#1f263d;--ok:#4cc38a;--brand:#ffd43b;--brand-hover:#ffdc5e;--brand-fg:#0b1220;color-scheme:dark}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.65 "Instrument Sans",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--accent);text-underline-offset:3px}
a:hover{color:var(--accent-hover)}
a:focus-visible,button:focus-visible,summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}
img{max-width:100%;height:auto}
.wrap{max-width:1152px;margin:0 auto;padding:0 20px}
.skip{position:absolute;left:-999px;top:0;background:var(--surface);padding:8px 12px;z-index:10}
.skip:focus{left:8px;top:8px}
header.site{background:var(--bg);border-bottom:1px solid var(--line)}
header.site .wrap{display:flex;flex-wrap:wrap;align-items:center;gap:12px 24px;min-height:64px;padding-top:10px;padding-bottom:10px}
.brand{display:flex;align-items:center;gap:10px;font-weight:600;font-size:15px;letter-spacing:-.01em;color:var(--fg);text-decoration:none;margin-right:auto}
.brand img{width:28px;height:28px;border-radius:6px}
nav.main ul{display:flex;flex-wrap:wrap;gap:4px 20px;list-style:none;margin:0;padding:0}
nav.main a{color:var(--muted);text-decoration:none;font-size:.9rem;transition:color .15s var(--ease)}
nav.main a:hover,nav.main a[aria-current=page]{color:var(--fg)}
.actions{display:flex;gap:8px;align-items:center}
.btn{display:inline-flex;align-items:center;height:36px;padding:0 14px;border-radius:8px;font-weight:500;text-decoration:none;font-size:.9rem;border:1px solid transparent;transition:background-color .15s var(--ease),color .15s var(--ease),border-color .15s var(--ease)}
.btn.primary{background:var(--brand);color:var(--brand-fg)}
.btn.primary:hover{background:var(--brand-hover);color:var(--brand-fg)}
.btn.ghost{border-color:var(--line-strong);color:var(--fg);background:var(--surface)}
.btn.ghost:hover{background:var(--raised);color:var(--fg)}
.actions .btn.ghost{border-color:transparent;background:transparent;color:var(--muted)}
.actions .btn.ghost:hover{color:var(--fg);background:transparent}
.cta-row .btn{height:44px;padding:0 18px;font-size:1rem}
/* Signed in (see AUTH_HEAD): hide sign-up links, show the app links. */
.signed-in [data-guest],html:not(.signed-in) [data-member]{display:none!important}
.night{position:relative;overflow:hidden;background:var(--night);color:var(--night-ink)}
.night-grid{position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(rgba(34,46,72,.55) 1px,transparent 1px),linear-gradient(90deg,rgba(34,46,72,.55) 1px,transparent 1px);background-size:44px 44px;-webkit-mask-image:radial-gradient(ellipse 80% 70% at 60% 40%,#000 30%,transparent 100%);mask-image:radial-gradient(ellipse 80% 70% at 60% 40%,#000 30%,transparent 100%)}
.night-grid .trails{position:absolute;left:0;top:0}
.night>.wrap,.night>.in{position:relative}
.hero{padding:56px 0 52px}
.hero h1{color:var(--night-ink)}
.hero .lede{color:var(--night-ink-2)}
.hero .lede:last-child{margin-bottom:0}
.body{padding:48px 20px 72px}
.crumbs{font-family:var(--mono);font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:var(--night-ink-2);margin-bottom:18px}
.crumbs ol{list-style:none;display:flex;flex-wrap:wrap;gap:8px;padding:0;margin:0}
.crumbs li+li::before{content:"/";margin-right:8px;color:var(--night-line)}
.crumbs a{color:var(--night-ink-2);text-decoration:none}
.crumbs a:hover{color:var(--hl)}
.crumbs [aria-current]{color:var(--night-ink)}
h1,h2{font-weight:600}
h1{font-size:clamp(2.2rem,4.8vw,3.4rem);line-height:1.04;letter-spacing:-.035em;margin:0 0 18px;max-width:22ch}
h2{font-size:clamp(1.45rem,2.5vw,1.85rem);line-height:1.15;letter-spacing:-.025em;margin:52px 0 12px}
.body>:first-child,.body>:first-child>:first-child{margin-top:0}
h3{font-size:1.08rem;margin:24px 0 6px;font-weight:600;letter-spacing:-.01em}
p,ul,ol{margin:0 0 14px}
.lede{font-size:1.15rem;color:var(--muted);max-width:62ch}
.prose{max-width:70ch}
.prose p,.prose li{color:var(--muted)}
.cta-row{display:flex;flex-wrap:wrap;gap:12px;margin:24px 0 8px}
.note{font-size:.9rem;color:var(--faint)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin:20px 0}
.card{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:22px;min-width:0}
.card h3{margin-top:0}
.card p{color:var(--muted)}
.card p:last-child{margin-bottom:0}
.card .price,.price{color:var(--fg);font-size:2rem;font-weight:600;letter-spacing:-.03em;margin:4px 0;font-variant-numeric:tabular-nums}
.badge{display:inline-block;font-family:var(--mono);font-size:.68rem;font-weight:500;letter-spacing:.06em;text-transform:uppercase;background:var(--hl);color:var(--night);padding:3px 8px;border-radius:5px;vertical-align:2px}
.table-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:14px;background:var(--surface);margin:16px 0}
table{border-collapse:collapse;width:100%;min-width:480px}
th,td{text-align:left;padding:12px 14px;border-bottom:1px solid var(--line);vertical-align:top}
th{font-family:var(--mono);font-size:.72rem;font-weight:500;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);background:var(--raised)}
tr:last-child td{border-bottom:0}
td.num{font-family:var(--mono);font-size:.92rem;font-variant-numeric:tabular-nums}
.ticks{list-style:none;padding:0}
.ticks li{padding-left:28px;position:relative;margin-bottom:8px}
.ticks li::before{content:"";position:absolute;left:6px;top:.5em;width:10px;height:5px;border-left:2px solid var(--ok);border-bottom:2px solid var(--ok);transform:rotate(-45deg)}
.steps{counter-reset:s;list-style:none;padding:0}
.steps li{counter-increment:s;padding-left:48px;position:relative;margin-bottom:18px}
.steps li::before{content:counter(s,decimal-leading-zero);position:absolute;left:0;top:.15em;display:grid;place-items:center;width:32px;height:24px;border:1px solid var(--line-strong);border-radius:6px;background:var(--surface);font:500 .72rem/1 var(--mono);color:var(--fg)}
.faq h3{margin-top:24px}
.tpl{margin:0}
.tpl img{display:block;width:100%;aspect-ratio:1600/2060;object-fit:cover;object-position:top;border-radius:12px;border:1px solid var(--line);background:#fff}
.tpl figcaption{margin-top:8px;font-weight:500}
.tpl figcaption span{display:block;font-weight:400;font-size:.88rem;color:var(--faint)}
.band{border:1px solid var(--night-line);border-radius:18px;margin-top:64px}
.band .in{padding:40px 36px}
.band .eyebrow{font-family:var(--mono);font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;color:var(--night-ink-2);margin:0 0 10px}
.band h2{margin:0 0 8px;color:var(--night-ink)}
.band p{color:var(--night-ink-2)}
.band .btn.primary{background:var(--hl);color:var(--night)}
.band .btn.primary:hover{background:#ffdc5e;color:var(--night)}
.band .btn.ghost{background:transparent;border-color:var(--night-line);color:var(--night-ink)}
.band .btn.ghost:hover{background:var(--night-2);color:var(--night-ink)}
.night a:focus-visible{outline-color:var(--hl)}
footer.site{border-top:1px solid var(--night-line);background:var(--night);color:var(--night-ink);padding:56px 0 32px;font-size:.9rem}
footer.site .cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:28px}
footer.site h2{font-family:var(--mono);font-size:.72rem;font-weight:500;letter-spacing:.1em;text-transform:uppercase;color:var(--night-ink-2);margin:0 0 14px}
footer.site p{color:var(--night-ink-2)}
footer.site ul{list-style:none;padding:0;margin:0}
footer.site li{margin-bottom:8px}
footer.site a{color:var(--night-ink);text-decoration:none}
footer.site a:hover{color:var(--hl)}
footer.site .mail{color:var(--hl)}
footer.site .legal{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;margin-top:40px;padding-top:24px;border-top:1px solid var(--night-line);color:var(--night-ink-2)}
footer.site .legal span{font-family:var(--mono);font-size:.75rem}
footer.site a:focus-visible{outline-color:var(--hl)}
@media (max-width:640px){header.site .wrap{column-gap:12px}.actions .btn{padding:0 12px}nav.main{order:3;width:100%;overflow-x:auto;scrollbar-width:none}nav.main ul{flex-wrap:nowrap;gap:18px;padding-bottom:4px}nav.main li{white-space:nowrap}.actions .btn.ghost{display:none}.hero{padding:36px 0 34px}.body{padding-top:32px}.band .in{padding:28px 22px}}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}
`;

const ORG_ID = `${SITE_URL}/#organization`;

function breadcrumbLd(crumbs) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: `${SITE_URL}${c.href}`,
    })),
  };
}

function faqLd(faq) {
  return {
    '@type': 'FAQPage',
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a.replace(/<[^>]+>/g, '') },
    })),
  };
}

function renderFaq(faq, heading = 'Frequently asked questions') {
  if (!faq || !faq.length) return '';
  return `<section class="faq prose" aria-labelledby="faq-h"><h2 id="faq-h">${esc(heading)}</h2>
${faq.map((item) => `<h3>${esc(item.q)}</h3>\n<p>${item.a}</p>`).join('\n')}
</section>`;
}

// These pages are static HTML, so the signed-in state comes from the same
// localStorage keys the app uses (services/api.js: authToken, user).
// AUTH_HEAD runs before first paint and only sets a class, so signed-in
// visitors never see "Sign up" flash. AUTH_BODY points the page's own
// start links (href="/register") at the right dashboard. Both run again
// on back/forward cache restores, in case the visitor signed in or out
// in between.
const AUTH_HEAD = `<script>try{document.documentElement.classList.toggle('signed-in',!!localStorage.getItem('authToken'))}catch(e){}</script>`;
const AUTH_BODY = `<script>(function(){
function apply(){
  var token=null,user=null;
  try{token=localStorage.getItem('authToken');user=JSON.parse(localStorage.getItem('user')||'null')}catch(e){}
  document.documentElement.classList.toggle('signed-in',!!token);
  var home=user&&user.role==='admin'?'/admin/dashboard':'/dashboard';
  document.querySelectorAll('a[data-member]').forEach(function(a){a.setAttribute('href',home)});
  document.querySelectorAll('a[href="/register"]:not([data-guest]),a[data-start]').forEach(function(a){
    a.setAttribute('data-start','');a.setAttribute('href',token?home:'/register');
  });
}
apply();
window.addEventListener('pageshow',function(e){if(e.persisted)apply()});
})();</script>`;

const ctaBand = (heading = 'Build your resume now', text = 'Free to start. No credit card needed.') => `
<section class="band night" aria-labelledby="cta-h">
  <div class="night-grid" aria-hidden="true"></div>
  <div class="in">
    <p class="eyebrow">Free AI resume builder</p>
    <h2 id="cta-h">${esc(heading)}</h2>
    <p>${esc(text)}</p>
    <div class="cta-row"><a class="btn primary" href="/register" data-guest>Create a free account</a><a class="btn ghost" href="/login" data-guest>Log in</a><a class="btn primary" href="/dashboard" data-member>Go to my resumes</a></div>
  </div>
</section>`;

/**
 * @param {object} page
 * @param {string} page.path      e.g. "/pricing"
 * @param {string} page.title     <title>, ≤ 60 chars where possible
 * @param {string} page.description meta description
 * @param {string} page.h1
 * @param {string} [page.lede]    intro paragraph (plain text)
 * @param {string} page.body      HTML for the main content
 * @param {Array}  [page.faq]     [{q, a}] rendered at the end and as FAQPage JSON-LD
 * @param {string} [page.crumb]   breadcrumb label (defaults to h1)
 * @param {object[]} [page.parents] breadcrumb items between Home and this page, [{name, href}]
 * @param {object[]} [page.extraLd] more JSON-LD nodes
 */
function renderPage(page) {
  const url = `${SITE_URL}${page.path}`;
  const crumbs = [{ name: 'Home', href: '/' }, ...(page.parents || []), { name: page.crumb || page.h1, href: page.path }];
  const graph = [
    // Repeated on every page so author/publisher references resolve here too.
    {
      '@type': 'Organization',
      '@id': ORG_ID,
      name: BRAND_NAME,
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/resume-builder-logo-512-light.png`,
      email: SUPPORT_EMAIL,
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: BRAND_NAME,
      alternateName: PRODUCT_NAME,
      url: `${SITE_URL}/`,
      publisher: { '@id': ORG_ID },
    },
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: page.title,
      description: page.description,
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      publisher: { '@id': ORG_ID },
    },
    breadcrumbLd(crumbs),
    ...(page.faq && page.faq.length ? [faqLd(page.faq)] : []),
    ...(page.extraLd || []),
  ];

  const nav = NAV.map((item) => `<li><a href="${item.href}"${item.href === page.path ? ' aria-current="page"' : ''}>${esc(item.label)}</a></li>`).join('');
  const footerCols = FOOTER_COLUMNS.map((col) => `<div><h2>${esc(col.heading)}</h2><ul>${col.links.map((l) => `<li><a href="${l.href}">${esc(l.label)}</a></li>`).join('')}</ul></div>`).join('');

  return `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#f7f4ee" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#080c16" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.ico">
<link rel="apple-touch-icon" href="/resume-builder-logo-192-light.png">
<link rel="manifest" href="/manifest.json">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(BRAND_NAME)}">
<meta property="og:locale" content="en_IN">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:image" content="${SITE_URL}/og/presmistique-og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(page.title)}">
<meta name="twitter:description" content="${esc(page.description)}">
<meta name="twitter:image" content="${SITE_URL}/og/presmistique-og.jpg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>
${AUTH_HEAD}
<style>${CSS.trim()}</style>
</head>
<body>
<a class="skip" href="#content">Skip to content</a>
<header class="site"><div class="wrap">
  <a class="brand" href="/" aria-label="${esc(BRAND_NAME)} home">
    <picture><source srcset="/resume-builder-logo-192-dark.png" media="(prefers-color-scheme: dark)"><img src="/resume-builder-logo-192-light.png" alt="" width="28" height="28"></picture>
    <span>${esc(BRAND_NAME)}</span>
  </a>
  <nav class="main" aria-label="Main"><ul>${nav}</ul></nav>
  <div class="actions"><a class="btn ghost" href="/login" data-guest>Log in</a><a class="btn primary" href="/register" data-guest>Sign up free</a><a class="btn primary" href="/dashboard" data-member>Dashboard</a></div>
</div></header>
<main id="content">
<section class="hero night">
<div class="night-grid" aria-hidden="true"></div>
<div class="wrap">
<nav class="crumbs" aria-label="Breadcrumb"><ol>${crumbs.map((c, i) => (i === crumbs.length - 1 ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${c.href}">${esc(c.name)}</a></li>`)).join('')}</ol></nav>
<h1>${esc(page.h1)}</h1>
${page.lede ? `<p class="lede">${esc(page.lede)}</p>` : ''}
</div>
</section>
<div class="wrap body">
${page.body}
${page.faqHidden ? '' : renderFaq(page.faq, page.faqHeading)}
${page.noCta ? '' : ctaBand(page.ctaHeading, page.ctaText)}
</div></main>
<footer class="site"><div class="wrap">
  <div class="cols">
    <div><h2>${esc(PRODUCT_NAME)}</h2><p>Build an ATS-friendly resume in your browser. Free templates and downloads, with optional pay-per-use AI tools.</p><p><a class="mail" href="mailto:${esc(SUPPORT_EMAIL)}">${esc(SUPPORT_EMAIL)}</a></p></div>
    ${footerCols}
  </div>
  <p class="legal">&copy; ${new Date().getFullYear()} ${esc(BRAND_NAME)}. All rights reserved.<span>Made in India</span></p>
</div></footer>
${AUTH_BODY}
<script src="/night-trails.js" defer></script>
</body>
</html>
`;
}

module.exports = { renderPage, esc, ctaBand, NAV, FOOTER_COLUMNS };
