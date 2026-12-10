const test = require('node:test');
const assert = require('node:assert');

const templates = require('./emailTemplates');
const { SAMPLES, TEMPLATE_FOR } = require('./emailSamples');
const { toText, safeUrl } = require('./emailLayout');

test('every sample builds a complete email', () => {
  for (const [type, sample] of Object.entries(SAMPLES)) {
    const email = templates[TEMPLATE_FOR[type] || type](sample());
    assert.ok(email.subject && !/\{\{|undefined|null/.test(email.subject), `${type} subject`);
    assert.match(email.html, /^<!doctype html>/, `${type} html`);
    assert.doesNotMatch(email.html, /\{\{|undefined|\[object Object\]/, `${type} placeholders`);
    assert.ok(email.text.length > 50, `${type} text`);
    assert.doesNotMatch(email.text, /<[a-z]/i, `${type} text has no tags`);
  }
});

test('every template has a sample', () => {
  const covered = new Set(Object.keys(SAMPLES).map((t) => TEMPLATE_FOR[t] || t));
  for (const name of Object.keys(templates)) assert.ok(covered.has(name), `${name} has no sample`);
});

test('user input is escaped, and $ patterns are kept as typed', () => {
  const email = templates.contactResponse({
    name: '<b>Asha</b>',
    subject: '"><script>alert(1)</script>',
    response: '<img src=x onerror=alert(1)>\ncost $& $1',
  });
  assert.doesNotMatch(email.html, /<script>|<img src=x|<b>Asha<\/b>/);
  assert.match(email.html, /&lt;img src=x/);
  assert.match(email.html, /cost \$&amp; \$1/);
});

test('links only allow http(s) and mailto', () => {
  assert.strictEqual(safeUrl('javascript:alert(1)'), '#');
  assert.strictEqual(safeUrl('https://presmistique.in/dashboard'), 'https://presmistique.in/dashboard');
  assert.strictEqual(safeUrl('mailto:a@b.co'), 'mailto:a@b.co');
});

test('plain text keeps labels next to values and shows link targets', () => {
  const text = toText(templates.paymentReceipt(SAMPLES.paymentReceipt()).html);
  assert.match(text, /Amount paid ₹199/);
  assert.match(text, /Use my tokens \(https?:\/\/[^)]+\/dashboard\)/);
});

test('admin emails have no support footer; user emails do', () => {
  assert.doesNotMatch(templates.adminFeedback(SAMPLES.adminFeedback()).html, /Questions\? Write to/);
  assert.match(templates.welcome(SAMPLES.welcome()).html, /Questions\? Write to/);
});
