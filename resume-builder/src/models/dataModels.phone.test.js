import { validators, sanitizePhoneInput } from './dataModels';

describe('sanitizePhoneInput', () => {
  test.each([
    ['abc98765def43210', '9876543210'],
    ['+91 98765 43210', '+91 98765 43210'],
    ['+91-98765-43210 ext. 5', '+91-98765-43210 . 5'],
    ['(022) 2345.6789', '(022) 2345.6789'],
    ['98+765+43210', '9876543210'],
    ['  +91 98765', '+91 98765'],
    ['phone: +91 98765 43210', '+91 98765 43210'],
    ['', ''],
    [undefined, '']
  ])('%p -> %p', (input, expected) => {
    expect(sanitizePhoneInput(input)).toBe(expected);
  });

  test('leading spaces are trimmed', () => {
    expect(sanitizePhoneInput('phone 098765 43210')).toBe('098765 43210');
  });

  test('a long pasted string keeps every digit (letters removed before the 20-char cap)', () => {
    expect(sanitizePhoneInput('Mobile number: +91 98765 43210')).toBe('+91 98765 43210');
  });

  test('never longer than 20 characters', () => {
    expect(sanitizePhoneInput('1'.repeat(40))).toHaveLength(20);
  });

  test('a cleaned real number passes validation', () => {
    expect(validators.phone(sanitizePhoneInput('Mob: 098765 43210'))).toBe(true);
  });
});

describe('validators.phone', () => {
  test.each([
    '+91 98765 43210',
    '9876543210',
    '09876543210',
    '+1 (555) 123-4567',
    '022-2345-6789',
    '+44 20 7946 0958'
  ])('accepts %s', (phone) => {
    expect(validators.phone(phone)).toBe(true);
  });

  test.each([
    '',
    '12345',
    'call me',
    '+91 98765 43210 ext 5',
    '1234567890123456'
  ])('rejects %p', (phone) => {
    expect(validators.phone(phone)).toBe(false);
  });

  test('copes with non-string input', () => {
    expect(validators.phone(undefined)).toBe(false);
    expect(validators.phone(null)).toBe(false);
  });
});
