import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_PHOTOS,
  MAX_PHOTO_SIZE_BYTES,
  MAX_PDF_SIZE_BYTES,
  MAX_AUDIO_SIZE_BYTES,
  ALLOWED_IMAGE_TYPES,
  ALLOWED_PDF_TYPES,
  ALLOWED_AUDIO_TYPES,
  MAX_AVATAR_SIZE_BYTES,
  ALLOWED_AVATAR_TYPES,
} from '../src/lib/constants.ts';
import {
  generateToken,
  formatFileSize,
  isValidEmail,
  getInitials,
  slugify,
} from '../src/lib/utils.ts';
import {
  experienceCreateSchema,
  experienceUpdateSchema,
  responseSubmissionSchema,
  contactFormSchema,
  profileUpdateSchema,
  signupSchema,
  verifyOtpSchema,
  resendOtpSchema,
  publicShareTokenSchema,
  sanitizePlainText,
} from '../src/lib/validations.ts';
import {
  isDuplicateSignupResponse,
  classifyOtpError,
  getClientIp,
} from '../src/lib/auth-utils.ts';
import { checkRateLimit } from '../src/lib/rate-limit.ts';

test('File upload limits enforce 4 photos and 5MB per photo', () => {
  assert.equal(MAX_PHOTOS, 4);
  assert.equal(MAX_PHOTO_SIZE_BYTES, 5 * 1024 * 1024);
  assert.equal(MAX_PDF_SIZE_BYTES, 10 * 1024 * 1024);
  assert.equal(MAX_AUDIO_SIZE_BYTES, 20 * 1024 * 1024);
  assert.ok(ALLOWED_IMAGE_TYPES.includes('image/jpeg'));
  assert.ok(ALLOWED_IMAGE_TYPES.includes('image/png'));
  assert.ok(ALLOWED_PDF_TYPES.includes('application/pdf'));
  assert.ok(ALLOWED_AUDIO_TYPES.includes('audio/mpeg'));
  assert.equal(MAX_AVATAR_SIZE_BYTES, 2 * 1024 * 1024);
  assert.ok(ALLOWED_AVATAR_TYPES.includes('image/jpeg'));
  assert.ok(ALLOWED_AVATAR_TYPES.includes('image/png'));
  assert.ok(ALLOWED_AVATAR_TYPES.includes('image/webp'));
});

test('generateToken produces unguessable URL-safe unique tokens', () => {
  const t1 = generateToken(32);
  const t2 = generateToken(32);
  assert.equal(t1.length, 32);
  assert.equal(t2.length, 32);
  assert.notEqual(t1, t2);
  assert.match(t1, /^[A-Za-z0-9]+$/);
});

test('public share token validation rejects invalid identifiers', () => {
  assert.equal(publicShareTokenSchema.safeParse('abc12345').success, true);
  assert.equal(publicShareTokenSchema.safeParse('../private').success, false);
  assert.equal(publicShareTokenSchema.safeParse('short').success, false);
  assert.equal(publicShareTokenSchema.safeParse('x'.repeat(129)).success, false);
});

test('utility helpers format and validate properly', () => {
  assert.equal(formatFileSize(500), '500 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(5 * 1024 * 1024), '5.0 MB');
  assert.equal(isValidEmail('user@iloveshare.com'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(getInitials('Priya Sharma'), 'PS');
  assert.equal(slugify('Happy Birthday!'), 'happy-birthday');
});

test('experienceCreateSchema validates valid and invalid payloads', () => {
  const valid = experienceCreateSchema.safeParse({
    title: 'Birthday for Priya',
    type: 'birthday',
    recipient_type: 'friend',
    recipient_name: 'Priya',
    sender_name: 'Aarav',
    message: 'Happy birthday!',
    theme: 'romantic',
    animations: ['confetti', 'cake'],
    language: 'en',
  });
  assert.equal(valid.success, true);

  const invalid = experienceCreateSchema.safeParse({
    title: '',
    type: 'birthday',
    recipient_type: 'friend',
    recipient_name: '',
    sender_name: 'Aarav',
  });
  assert.equal(invalid.success, false);
});

test('responseSubmissionSchema enforces 1-5 star rating and required token', () => {
  const valid = responseSubmissionSchema.safeParse({
    token: 'abc123456789',
    response_type: 'thank_you',
    response_value: 'Thank You',
    star_rating: 5,
    written_feedback: 'Loved it!',
  });
  assert.equal(valid.success, true);

  const invalidRating = responseSubmissionSchema.safeParse({
    token: 'abc123456789',
    response_type: 'thank_you',
    response_value: 'Thank You',
    star_rating: 6,
  });
  assert.equal(invalidRating.success, false);
});

test('contactFormSchema and profileUpdateSchema validate inputs', () => {
  assert.equal(
    contactFormSchema.safeParse({
      name: 'Riya',
      email: 'riya@example.com',
      subject: 'Question',
      message: 'Hello, I have a question about iLoveShare.',
    }).success,
    true
  );

  assert.equal(
    profileUpdateSchema.safeParse({
      full_name: 'Riya Kapoor',
      bio: 'Creating surprises.',
    }).success,
    true
  );

  assert.equal(profileUpdateSchema.safeParse({ full_name: '', bio: 'Bio' }).success, false);
  assert.equal(profileUpdateSchema.safeParse({ full_name: 'Riya', bio: 'x'.repeat(501) }).success, false);
  assert.equal(profileUpdateSchema.safeParse({ full_name: 'Riya', bio: '', email: 'other@example.com' }).success, false);
  assert.equal(profileUpdateSchema.safeParse({ full_name: 'Riya', bio: '', role: 'admin' }).success, false);

  assert.equal(sanitizePlainText('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
});

test('checkRateLimit enforces sliding window limit', () => {
  const key = `test-${Date.now()}`;
  const r1 = checkRateLimit(key, 2, 60_000);
  const r2 = checkRateLimit(key, 2, 60_000);
  const r3 = checkRateLimit(key, 2, 60_000);
  assert.equal(r1.allowed, true);
  assert.equal(r2.allowed, true);
  assert.equal(r3.allowed, false);
  assert.equal(r3.remaining, 0);
});

test('signupSchema validates, normalizes email, and enforces password & terms', () => {
  const valid = signupSchema.safeParse({
    fullName: '  Priya Sharma  ',
    email: '  Priya@Example.COM ',
    password: 'Password1',
    agreeToTerms: true,
  });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.fullName, 'Priya Sharma');
    assert.equal(valid.data.email, 'priya@example.com');
  }

  assert.equal(
    signupSchema.safeParse({
      fullName: 'Priya',
      email: 'priya@example.com',
      password: 'weak',
      agreeToTerms: true,
    }).success,
    false
  );

  assert.equal(
    signupSchema.safeParse({
      fullName: 'Priya',
      email: 'priya@example.com',
      password: 'Password1',
      agreeToTerms: false,
    }).success,
    false
  );
});

test('verifyOtpSchema and resendOtpSchema validate OTP format and email', () => {
  assert.equal(
    verifyOtpSchema.safeParse({ email: ' User@Example.com ', token: '123456' }).success,
    true
  );
  assert.equal(
    verifyOtpSchema.safeParse({ email: 'user@example.com', token: '12345678' }).success,
    true
  );
  // Too short
  assert.equal(
    verifyOtpSchema.safeParse({ email: 'user@example.com', token: '12345' }).success,
    false
  );
  // Non-numeric
  assert.equal(
    verifyOtpSchema.safeParse({ email: 'user@example.com', token: '12ab56' }).success,
    false
  );
  assert.equal(
    resendOtpSchema.safeParse({ email: 'user@example.com' }).success,
    true
  );
  assert.equal(
    resendOtpSchema.safeParse({ email: 'invalid-email' }).success,
    false
  );
});

test('isDuplicateSignupResponse detects explicit errors and masked empty identities', () => {
  assert.equal(
    isDuplicateSignupResponse({ code: 'user_already_exists', message: 'User already registered' }, null),
    true
  );
  assert.equal(
    isDuplicateSignupResponse(null, { identities: [] }),
    true
  );
  assert.equal(
    isDuplicateSignupResponse(null, { identities: [{ id: '1' }] }),
    false
  );
  assert.equal(
    isDuplicateSignupResponse({ message: 'Invalid password' }, null),
    false
  );
});

test('classifyOtpError distinguishes expired, invalid, and rate-limited OTPs', () => {
  const expired = classifyOtpError({ code: 'otp_expired', message: 'Token has expired or is invalid' });
  assert.equal(expired.code, 'expired');
  assert.equal(expired.status, 400);

  const rateLimited = classifyOtpError({ code: 'over_email_send_rate_limit', message: 'Too many requests' });
  assert.equal(rateLimited.code, 'rate_limited');
  assert.equal(rateLimited.status, 429);

  const invalid = classifyOtpError({ message: 'Invalid token' });
  assert.equal(invalid.code, 'invalid');
  assert.equal(invalid.status, 400);
});

test('OTP brute-force rate limiting blocks after 5 attempts per email', () => {
  const emailKey = `verify-otp:email:brute-${Date.now()}@example.com`;
  for (let i = 0; i < 5; i++) {
    assert.equal(checkRateLimit(emailKey, 5, 15 * 60_000).allowed, true);
  }
  const blocked = checkRateLimit(emailKey, 5, 15 * 60_000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);

  // Separate email remains unaffected
  const otherKey = `verify-otp:email:other-${Date.now()}@example.com`;
  assert.equal(checkRateLimit(otherKey, 5, 15 * 60_000).allowed, true);
});

test('getClientIp extracts first forwarded IP cleanly', () => {
  const headers = new Headers({ 'x-forwarded-for': '203.0.113.10, 10.0.0.1' });
  assert.equal(getClientIp(headers), '203.0.113.10');
  assert.equal(getClientIp(new Headers()), 'unknown');
});

test('experienceUpdateSchema strips disallowed fields to prevent mass assignment', () => {
  const parsed = experienceUpdateSchema.safeParse({
    title: 'Updated Title',
    status: 'archived',
    user_id: 'attacker-id',
    view_count: 99999,
    is_deleted: true,
    token: 'hijacked-token',
  });
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.title, 'Updated Title');
    assert.equal(parsed.data.status, 'archived');
    assert.equal('user_id' in parsed.data, false);
    assert.equal('view_count' in parsed.data, false);
    assert.equal('is_deleted' in parsed.data, false);
    assert.equal('token' in parsed.data, false);
  }
});
