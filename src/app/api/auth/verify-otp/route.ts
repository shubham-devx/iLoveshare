import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { verifyOtpSchema } from '@/lib/validations';
import { classifyOtpError, getClientIp } from '@/lib/auth-utils';

/**
 * POST /api/auth/verify-otp
 * Brute-force protected OTP verification endpoint.
 * Enforces both IP-based and email-based sliding-window rate limits.
 * Session cookies are written directly via @supabase/ssr cookies(); tokens are never returned in JSON.
 */
export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    const ipRate = checkRateLimit(`verify-otp:ip:${ip}`, 15, 15 * 60_000);
    if (!ipRate.allowed) {
      const retryAfterSec = Math.max(1, Math.ceil((ipRate.resetAt - Date.now()) / 1000));
      return NextResponse.json(
        {
          error: 'Too many verification attempts. Please wait 15 minutes and try again.',
          code: 'rate_limited',
        },
        {
          status: 429,
          headers: { 'Retry-After': String(retryAfterSec) },
        }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = verifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Invalid verification code.';
      return NextResponse.json(
        { error: firstIssue, code: 'validation_error' },
        { status: 400 }
      );
    }

    const { email, token } = parsed.data;

    // Per-email brute-force protection: max 5 OTP attempts per 15 minutes
    const emailRate = checkRateLimit(`verify-otp:email:${email}`, 5, 15 * 60_000);
    if (!emailRate.allowed) {
      const retryAfterSec = Math.max(1, Math.ceil((emailRate.resetAt - Date.now()) / 1000));
      return NextResponse.json(
        {
          error: 'Too many incorrect code attempts for this email. Please wait 15 minutes or request a new code.',
          code: 'rate_limited',
        },
        {
          status: 429,
          headers: { 'Retry-After': String(retryAfterSec) },
        }
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'signup',
    });

    if (error) {
      const classified = classifyOtpError(error);
      return NextResponse.json(
        { error: classified.message, code: classified.code },
        { status: classified.status }
      );
    }

    // Verify email ownership and active session before granting access
    if (!data.session || !data.user?.email_confirmed_at) {
      return NextResponse.json(
        {
          error: 'Email verification could not be confirmed. Please try again.',
          code: 'verification_incomplete',
        },
        { status: 401 }
      );
    }

    return NextResponse.json({ verified: true }, { status: 200 });
  } catch (error) {
    console.error('Verify OTP API error:', error);
    return NextResponse.json(
      { error: 'Unable to verify code right now. Please try again.', code: 'server_error' },
      { status: 500 }
    );
  }
}
