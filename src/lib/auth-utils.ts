/**
 * Pure authentication helper utilities shared by /api/auth/* routes and unit tests.
 */

export function getClientIp(headers: Pick<Headers, 'get'>): string {
  return (
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    headers.get('x-real-ip') ||
    'unknown'
  );
}

/**
 * Detects duplicate account creation in Supabase Auth.
 * When email confirmation is enabled, Supabase returns a fake user with
 * `identities: []` and `error: null` instead of throwing an error, to prevent
 * enumeration — we detect both explicit errors and empty `identities`.
 */
export function isDuplicateSignupResponse(
  error: { message?: string; code?: string } | null | undefined,
  user: { identities?: unknown[] | null } | null | undefined
): boolean {
  if (error) {
    const msg = (error.message || '').toLowerCase();
    const code = (error.code || '').toLowerCase();
    if (
      code === 'user_already_exists' ||
      msg.includes('already registered') ||
      msg.includes('already exists')
    ) {
      return true;
    }
  }

  if (user && Array.isArray(user.identities) && user.identities.length === 0) {
    return true;
  }

  return false;
}

export interface ClassifiedOtpError {
  code: 'expired' | 'invalid' | 'rate_limited';
  status: 400 | 429;
  message: string;
}

/**
 * Maps Supabase OTP verification errors to safe, actionable client messages.
 */
export function classifyOtpError(
  error: { message?: string; code?: string } | null | undefined
): ClassifiedOtpError {
  const msg = (error?.message || '').toLowerCase();
  const code = (error?.code || '').toLowerCase();

  if (
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    msg.includes('rate limit') ||
    msg.includes('too many')
  ) {
    return {
      code: 'rate_limited',
      status: 429,
      message: 'Too many verification attempts. Please wait a few minutes and try again.',
    };
  }

  if (code === 'otp_expired' || msg.includes('expired')) {
    return {
      code: 'expired',
      status: 400,
      message: 'This verification code has expired. Please request a new code.',
    };
  }

  return {
    code: 'invalid',
    status: 400,
    message: 'Invalid verification code. Please check the code and try again.',
  };
}
