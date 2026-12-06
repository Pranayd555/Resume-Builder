import { validators } from './dataModels';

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
