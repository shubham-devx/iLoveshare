import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { signupSchema } from '@/lib/validations';
import { getClientIp, isDuplicateSignupResponse } from '@/lib/auth-utils';

/**
 * POST /api/auth/signup
 * Server-validated, rate-limited registration endpoint.
 * Sets HttpOnly session cookies via @supabase/ssr if email confirmation is disabled;
 * never returns raw tokens or sensitive user objects in the JSON body.
 */
export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    const ipRate = checkRateLimit(`signup:ip:${ip}`, 10, 10 * 60_000);
    if (!ipRate.allowed) {
      return NextResponse.json(
        {
          error: 'Too many signup attempts. Please wait a few minutes and try again.',
          code: 'rate_limited',
        },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Please check your input.';
      return NextResponse.json(
        { error: firstIssue, code: 'validation_error' },
        { status: 400 }
      );
    }

    const { fullName, email, password } = parsed.data;

    const emailRate = checkRateLimit(`signup:email:${email}`, 4, 10 * 60_000);
    if (!emailRate.allowed) {
      return NextResponse.json(
        {
          error: 'Too many signup attempts for this email. Please wait a few minutes.',
          code: 'rate_limited',
        },
        { status: 429 }
      );
    }

    const origin = request.nextUrl.origin;
    const supabase = await createClient();

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
        emailRedirectTo: `${origin}/auth/callback`,
      },
    });

    if (isDuplicateSignupResponse(error, data?.user)) {
      return NextResponse.json(
        {
          error: 'An account with this email already exists. Please sign in instead.',
          code: 'account_exists',
        },
        { status: 409 }
      );
    }

    if (error) {
      const isRateLimited =
        error.message?.toLowerCase().includes('rate limit') ||
        error.code === 'over_email_send_rate_limit';
      return NextResponse.json(
        {
          error: isRateLimited
            ? 'Too many email requests. Please wait a minute before trying again.'
            : error.message || 'Registration failed. Please try again.',
          code: isRateLimited ? 'rate_limited' : 'signup_failed',
        },
        { status: isRateLimited ? 429 : 400 }
      );
    }

    return NextResponse.json(
      {
        requiresVerification: !data.session,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Signup API error:', error);
    return NextResponse.json(
      { error: 'Unable to complete registration right now. Please try again.', code: 'server_error' },
      { status: 500 }
    );
  }
}
