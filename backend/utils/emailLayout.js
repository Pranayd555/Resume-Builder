// Shared look for every email: the website's night header with the
// highlighter accent, a warm paper card and plain, inline-styled blocks.
//
// Email clients ignore most CSS, so everything is tables with inline styles.
// The <style> block only adds extras where supported: dark mode
// (Apple Mail, Outlook.com) and the narrow-screen padding.
//
// Every block helper takes plain text and escapes it. Pass HTML you built
// with these helpers through `raw()`.

const { BRAND_NAME, PRODUCT_NAME, supportEmail, siteUrl } = require('../config/brand');

// Colours from resume-builder/src/styles/tokens.css (.paper and night).
const C = {
  paper: '#f7f4ee',
  surface: '#fdfbf7',
  raised: '#efe9df',
  line: '#e5ddd0',
  ink: '#1f1b16',
  ink2: '#5e554a',
  ink3: '#70675c',
  accent: '#2445a6',
  night: '#0b1220',
  night2: '#121b2e',
  nightLine: '#222e48',
  nightInk: '#ecf0f7',
  nightInk2: '#9ca8c0',
  highlight: '#ffd43b',
};

const TONES = {
  info: { fg: '#2445a6', bg: '#e9ecf4' },
  success: { fg: '#1f7a4d', bg: '#e9f5ee' },
  warning: { fg: '#9a5700', bg: '#fcf3e4' },
  danger: { fg: '#b42318', bg: '#fdecea' },
};

const SANS = "'Instrument Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const MONO = "'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";

const RAW = Symbol('raw');
/** Mark a string as already-safe HTML. */
const raw = (html) => ({ [RAW]: String(html) });

/** Escape text for HTML. Values made with raw() pass through. */
function esc(value) {
  if (value && value[RAW] !== undefined) return value[RAW];
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Escape and keep line breaks (messages people typed). */
const multiline = (text) => esc(text).replace(/\r?\n/g, '<br>');

/** Only http(s) and mailto links; anything else becomes "#". */
function safeUrl(url) {
  const s = String(url ?? '').trim();
  return /^(https?:|mailto:)/i.test(s) ? esc(s) : '#';
}

const join = (blocks) => blocks.filter(Boolean).map((b) => (typeof b === 'string' ? b : esc(b))).join('\n');

// ---- Blocks ----

const p = (text, { muted = false, small = false } = {}) =>
  `<p class="${muted ? 'em-ink2' : 'em-ink'}" style="margin:0 0 16px;font-family:${SANS};font-size:${small ? 14 : 16}px;line-height:1.6;color:${muted ? C.ink2 : C.ink};">${esc(text)}</p>`;

const h2 = (text) =>
  `<h2 class="em-ink" style="margin:28px 0 12px;font-family:${SANS};font-size:18px;line-height:1.3;font-weight:600;letter-spacing:-0.01em;color:${C.ink};">${esc(text)}</h2>`;

/** Small uppercase mono label, like the site's eyebrows. */
const label = (text) =>
  `<p class="em-ink3" style="margin:0 0 8px;font-family:${MONO};font-size:11px;line-height:1.4;letter-spacing:0.12em;text-transform:uppercase;color:${C.ink3};">${esc(text)}</p>`;

/** The one call to action: highlighter yellow, like the site. */
const button = (href, text) => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;">
  <tr><td bgcolor="${C.highlight}" style="border-radius:8px;">
    <a class="em-btn" href="${safeUrl(href)}" target="_blank" style="display:inline-block;padding:14px 22px;font-family:${SANS};font-size:16px;font-weight:600;line-height:1;color:${C.night};text-decoration:none;border-radius:8px;">${esc(text)} &rarr;</a>
  </td></tr>
</table>`;

/** A one-time code on the night panel. */
const code = (value, caption) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 20px;">
  <tr><td align="center" bgcolor="${C.night}" style="padding:24px 16px;border-radius:12px;">
    <p style="margin:0 0 10px;font-family:${MONO};font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:${C.nightInk2};">${esc(caption || 'Your code')}</p>
    <p style="margin:0;font-family:${MONO};font-size:34px;line-height:1.1;font-weight:500;letter-spacing:10px;color:${C.highlight};">${esc(value)}</p>
  </td></tr>
</table>`;

/** Label / value rows, e.g. receipt details. rows: [[label, value], ...] */
const details = (rows) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="em-line" style="margin:4px 0 24px;border-top:1px solid ${C.line};">
${rows.filter(Boolean).map(([k, v]) => `  <tr>
    <td class="em-line em-ink3" valign="top" style="padding:12px 12px 12px 0;border-bottom:1px solid ${C.line};font-family:${MONO};font-size:11px;line-height:1.6;letter-spacing:0.1em;text-transform:uppercase;color:${C.ink3};white-space:nowrap;">${esc(k)}</td>
    <td class="em-line em-ink" valign="top" align="right" style="padding:12px 0;border-bottom:1px solid ${C.line};font-family:${SANS};font-size:15px;line-height:1.5;color:${C.ink};word-break:break-word;">${esc(v)}</td>
  </tr>`).join('\n')}
</table>`;

/** A big number with a caption, e.g. tokens added. */
const stat = (value, caption) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 24px;">
  <tr><td class="em-well" bgcolor="${C.raised}" style="padding:20px 22px;border-radius:12px;">
    <p class="em-ink" style="margin:0;font-family:${SANS};font-size:36px;line-height:1.1;font-weight:600;letter-spacing:-0.03em;color:${C.ink};">${esc(value)}</p>
    <p class="em-ink2" style="margin:6px 0 0;font-family:${SANS};font-size:14px;line-height:1.5;color:${C.ink2};">${esc(caption)}</p>
  </td></tr>
</table>`;

/** A tinted note with a coloured left rule. tone: info | success | warning | danger */
const note = (text, tone = 'info', title = '') => {
  const t = TONES[tone] || TONES.info;
  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px;">
  <tr><td bgcolor="${t.bg}" style="padding:14px 16px;border-left:3px solid ${t.fg};border-radius:4px;">
    ${title ? `<p style="margin:0 0 4px;font-family:${SANS};font-size:14px;line-height:1.5;font-weight:600;color:${t.fg};">${esc(title)}</p>` : ''}
    <p style="margin:0;font-family:${SANS};font-size:14px;line-height:1.6;color:${C.ink};">${esc(text)}</p>
  </td></tr>
</table>`;
};

/** Numbered steps with mono numbers. */
const steps = (items) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
${items.map((item, i) => `  <tr>
    <td valign="top" class="em-ink3" style="width:32px;padding:6px 0;font-family:${MONO};font-size:13px;line-height:1.6;color:${C.ink3};">${String(i + 1).padStart(2, '0')}</td>
    <td valign="top" class="em-ink" style="padding:6px 0;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.ink};">${esc(item)}</td>
  </tr>`).join('\n')}
</table>`;

/** Feature rows: [[title, text], ...] */
const features = (items) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
${items.map(([title, text]) => `  <tr><td class="em-line" style="padding:14px 0;border-bottom:1px solid ${C.line};">
    <p class="em-ink" style="margin:0 0 4px;font-family:${SANS};font-size:15px;line-height:1.4;font-weight:600;color:${C.ink};">${esc(title)}</p>
    <p class="em-ink2" style="margin:0;font-family:${SANS};font-size:14px;line-height:1.6;color:${C.ink2};">${esc(text)}</p>
  </td></tr>`).join('\n')}
</table>`;

/** A quoted message someone typed (keeps line breaks). */
const message = (text, caption) => `
${caption ? label(caption) : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
  <tr><td class="em-well em-ink" bgcolor="${C.raised}" style="padding:16px 18px;border-radius:8px;font-family:${SANS};font-size:15px;line-height:1.65;color:${C.ink};">${multiline(text)}</td></tr>
</table>`;

/** Preformatted text, e.g. JSON for admin alerts. */
const pre = (text) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
  <tr><td bgcolor="${C.night}" style="padding:14px 16px;border-radius:8px;font-family:${MONO};font-size:12px;line-height:1.6;color:${C.nightInk};white-space:pre-wrap;word-break:break-word;">${esc(text)}</td></tr>
</table>`;

const link = (href, text) =>
  raw(`<a href="${safeUrl(href)}" target="_blank" style="color:${C.accent};text-decoration:underline;">${esc(text ?? href)}</a>`);

/** A paragraph that mixes text and raw() pieces. */
const rich = (parts, opts = {}) => p(raw(parts.map(esc).join('')), opts);

// ---- Page ----

function titleHtml(title, highlight) {
  const t = String(title);
  const i = highlight ? t.lastIndexOf(highlight) : -1;
  if (i < 0) return esc(t);
  return `${esc(t.slice(0, i))}<span style="background-color:${C.highlight};color:${C.night};padding:0 4px;margin:0 1px;border-radius:3px;">${esc(highlight)}</span>${esc(t.slice(i + highlight.length))}`;
}

/**
 * Wrap content in the shared email page.
 * @param {object} o
 * @param {string} o.title       headline in the night header
 * @param {string} [o.highlight] part of the title to mark with the highlighter
 * @param {string} [o.eyebrow]   small mono label above the title
 * @param {string} [o.preheader] inbox preview text
 * @param {string[]} o.body      blocks from the helpers above
 * @param {string} [o.reason]    footer line: why the reader got this email
 * @param {boolean} [o.admin]    internal email: no support footer
 */
function layout({ title, highlight, eyebrow, preheader, body, reason, admin = false }) {
  const site = siteUrl();
  const support = supportEmail();
  const year = new Date().getFullYear();
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${esc(title)}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;600&family=JetBrains+Mono:wght@500&display=swap');
  body{margin:0;padding:0;width:100%!important;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}
  a{color:${C.accent}}
  @media (max-width:600px){.em-pad{padding-left:22px!important;padding-right:22px!important}.em-h1{font-size:26px!important}}
  @media (prefers-color-scheme:dark){
    .em-bg{background-color:#080c16!important}
    .em-card{background-color:#101726!important;border-color:#24304a!important}
    .em-well{background-color:#182134!important}
    .em-line{border-color:#24304a!important}
    .em-ink{color:#ecf0f7!important}
    .em-ink2{color:#a4afc4!important}
    .em-ink3{color:#8491aa!important}
    .em-card a{color:#8aa4f0!important}
    .em-card a.em-btn{color:${C.night}!important}
  }
</style>
</head>
<body class="em-bg" style="margin:0;padding:0;background-color:${C.paper};">
${preheader ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${C.paper};opacity:0;">${esc(preheader)}${'&#8204;&nbsp;'.repeat(40)}</div>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="em-bg" bgcolor="${C.paper}" style="background-color:${C.paper};">
  <tr><td align="center" style="padding:32px 12px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;">
      <tr><td bgcolor="${C.night}" class="em-pad" style="padding:28px 36px 32px;border-radius:14px 14px 0 0;background-color:${C.night};">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
          <td style="padding-right:10px;vertical-align:middle;"><img src="${esc(site)}/resume-builder-logo-192-dark.png" width="28" height="28" alt="" style="display:block;border:0;border-radius:6px;"></td>
          <td style="vertical-align:middle;font-family:${SANS};font-size:16px;font-weight:600;letter-spacing:-0.01em;color:${C.nightInk};">${esc(BRAND_NAME)}</td>
        </tr></table>
        ${eyebrow ? `<p style="margin:28px 0 10px;font-family:${MONO};font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:${C.nightInk2};">${esc(eyebrow)}</p>` : '<div style="height:24px;line-height:24px;">&nbsp;</div>'}
        <h1 class="em-h1" style="margin:0;font-family:${SANS};font-size:30px;line-height:1.2;font-weight:600;letter-spacing:-0.03em;color:${C.nightInk};">${titleHtml(title, highlight)}</h1>
      </td></tr>
      <tr><td class="em-card em-pad" bgcolor="${C.surface}" style="padding:32px 36px 12px;background-color:${C.surface};border:1px solid ${C.line};border-top:0;border-radius:0 0 14px 14px;">
${join(body)}
      </td></tr>
      <tr><td class="em-pad em-ink3" style="padding:24px 36px 0;font-family:${SANS};font-size:12px;line-height:1.7;color:${C.ink3};">
        ${reason ? `<p class="em-ink3" style="margin:0 0 8px;color:${C.ink3};">${esc(reason)}</p>` : ''}
        ${admin ? '' : `<p class="em-ink3" style="margin:0 0 8px;color:${C.ink3};">Questions? Write to <a href="mailto:${esc(support)}" style="color:${C.ink2};">${esc(support)}</a>.</p>`}
        <p class="em-ink3" style="margin:0;color:${C.ink3};">&copy; ${year} <a href="${esc(site)}" style="color:${C.ink3};text-decoration:none;">${esc(PRODUCT_NAME)}</a> &middot; Made in India</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

/** Plain-text version of an email built with layout(). */
function toText(html) {
  return String(html)
    .replace(/<head[\s\S]*?<\/head>/i, '')
    .replace(/>\s+</g, '><')
    .replace(/<\/td><td/gi, '</td> <td')
    .replace(/<div style="display:none[\s\S]*?<\/div>/i, '')
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (m, href, text) => {
      const label = text.replace(/<[^>]+>/g, '').replace(/&rarr;/g, '').trim();
      const url = href.replace(/^mailto:/i, '');
      return label === url || href === '#' ? label : `${label} (${url})`;
    })
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h1|h2|tr|table)>/gi, '\n')
    .replace(/<\/td>/gi, '  ')
    .replace(/<[^>]+>/g, '')
    .replace(/&rarr;/g, '->')
    .replace(/&middot;/g, '·')
    .replace(/&copy;/g, '©')
    .replace(/&nbsp;|&#8204;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

module.exports = {
  esc, raw, multiline, safeUrl, layout, toText,
  p, h2, label, button, code, details, stat, note, steps, features, message, pre, link, rich,
};
