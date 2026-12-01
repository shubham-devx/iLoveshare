import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { resendOtpSchema } from '@/lib/validations';
import { getClientIp } from '@/lib/auth-utils';

/**
 * POST /api/auth/resend-otp
 * Rate-limited OTP resend endpoint to prevent email bombing.
 */
export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    const ipRate = checkRateLimit(`resend-otp:ip:${ip}`, 6, 10 * 60_000);
    if (!ipRate.allowed) {
      return NextResponse.json(
        { error: 'Too many resend requests. Please wait a few minutes.', code: 'rate_limited' },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = resendOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please provide a valid email address.', code: 'validation_error' },
        { status: 400 }
      );
    }

    const { email } = parsed.data;
    const emailRate = checkRateLimit(`resend-otp:email:${email}`, 3, 5 * 60_000);
    if (!emailRate.allowed) {
      return NextResponse.json(
        { error: 'Please wait a few minutes before requesting another code.', code: 'rate_limited' },
        { status: 429 }
      );
    }

    const supabase = await createClient();
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
    });

    if (error) {
      const isRateLimited =
        error.message?.toLowerCase().includes('rate limit') ||
        error.code === 'over_email_send_rate_limit';
      return NextResponse.json(
        {
          error: isRateLimited
            ? 'Please wait a moment before requesting another verification code.'
            : error.message || 'Failed to resend verification code.',
          code: isRateLimited ? 'rate_limited' : 'resend_failed',
        },
        { status: isRateLimited ? 429 : 400 }
      );
    }

    return NextResponse.json({ sent: true }, { status: 200 });
  } catch (error) {
    console.error('Resend OTP API error:', error);
    return NextResponse.json(
      { error: 'Unable to resend code right now. Please try again.', code: 'server_error' },
      { status: 500 }
    );
  }
}
