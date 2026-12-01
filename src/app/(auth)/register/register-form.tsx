'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Eye, EyeOff, Mail, Lock, User, Sparkles, KeyRound, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/constants';
import { signupSchema } from '@/lib/validations';

const registerFormSchema = signupSchema
  .extend({
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

type RegisterForm = z.infer<typeof registerFormSchema>;

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const router = useRouter();

  // Synchronous in-flight locks prevent duplicate submissions on double-click / Enter spam
  const verifyLockRef = useRef(false);
  const resendLockRef = useRef(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // Pre-warm the dashboard bundle as soon as the user reaches OTP verification
  useEffect(() => {
    if (emailSent) {
      router.prefetch(ROUTES.DASHBOARD);
    }
  }, [emailSent, router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerFormSchema),
  });

  const onSubmit = async (data: RegisterForm) => {
    setFormError(null);

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: data.fullName,
          email: data.email,
          password: data.password,
          agreeToTerms: data.agreeToTerms,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        requiresVerification?: boolean;
        error?: string;
        code?: string;
      };

      if (!res.ok) {
        const msg = payload.error || 'Registration failed. Please try again.';
        setFormError(msg);
        toast.error(msg);
        return;
      }

      if (!payload.requiresVerification) {
        toast.success('Account created! Welcome to iLoveShares 🎉');
        router.replace(ROUTES.DASHBOARD);
        return;
      }

      setRegisteredEmail(data.email.trim().toLowerCase());
      setEmailSent(true);
      setOtp('');
      setOtpError(null);
      setResendCooldown(60);
      toast.success('Verification code sent! Please check your email.');
    } catch {
      const msg = 'Network error. Please check your connection and try again.';
      setFormError(msg);
      toast.error(msg);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyLockRef.current) return;

    const cleaned = otp.replace(/\s+/g, '');
    if (cleaned.length < 6) {
      const msg = 'Please enter the verification code from your email.';
      setOtpError(msg);
      toast.error(msg);
      return;
    }

    verifyLockRef.current = true;
    setIsVerifying(true);
    setOtpError(null);

    let navigated = false;
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: registeredEmail,
          token: cleaned,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        verified?: boolean;
        error?: string;
        code?: string;
      };

      if (!res.ok || !payload.verified) {
        const msg = payload.error || 'Invalid or expired code. Please try again.';
        setOtpError(msg);
        toast.error(msg);
        return;
      }

      navigated = true;
      toast.success('Email verified! Welcome to iLoveShares 🎉');
      router.replace(ROUTES.DASHBOARD);
    } catch {
      const msg = 'Network error while verifying code. Please try again.';
      setOtpError(msg);
      toast.error(msg);
    } finally {
      if (!navigated) {
        setIsVerifying(false);
        verifyLockRef.current = false;
      }
    }
  };

  const handleResendCode = async () => {
    if (resendCooldown > 0 || !registeredEmail || resendLockRef.current) return;
    resendLockRef.current = true;
    setIsResending(true);
    setOtpError(null);

    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: registeredEmail }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        sent?: boolean;
        error?: string;
      };

      if (!res.ok || !payload.sent) {
        const msg = payload.error || 'Failed to resend code. Please wait a moment.';
        setOtpError(msg);
        toast.error(msg);
        return;
      }

      setResendCooldown(60);
      toast.success('A new verification code has been sent!');
    } catch {
      const msg = 'Network error while resending code. Please try again.';
      setOtpError(msg);
      toast.error(msg);
    } finally {
      setIsResending(false);
      resendLockRef.current = false;
    }
  };

  if (emailSent) {
    return (
      <div className="animate-fade-in-up text-center">
        <div className="text-5xl mb-4">📬</div>
        <h1 className="font-serif text-3xl font-bold text-brand-text mb-2">
          Verify Your Email
        </h1>
        <p className="text-brand-muted text-sm mb-6">
          We sent a verification code to{' '}
          <span className="font-semibold text-brand-text">{registeredEmail}</span>.
          Enter it below to activate your account.
        </p>

        <form onSubmit={handleVerifyOtp} className="space-y-4 text-left mb-6">
          <div className="relative">
            <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted" />
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              value={otp}
              disabled={isVerifying}
              onChange={(e) => {
                setOtp(e.target.value.replace(/[^0-9]/g, '').slice(0, 8));
                if (otpError) setOtpError(null);
              }}
              placeholder="Enter verification code"
              aria-invalid={Boolean(otpError)}
              className="w-full h-12 pl-10 pr-4 rounded-xl border border-brand-border bg-brand-surface text-brand-text placeholder:text-brand-muted text-center text-lg font-mono tracking-[0.25em] focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent transition-all disabled:opacity-60"
            />
          </div>

          {otpError && (
            <p role="alert" className="text-xs text-red-500 text-center">
              {otpError}
            </p>
          )}

          <Button
            type="submit"
            className="w-full btn-primary"
            size="lg"
            loading={isVerifying}
            disabled={otp.length < 6 || isVerifying}
          >
            Verify &amp; Continue
          </Button>
        </form>

        <div className="p-4 rounded-xl bg-brand-primary/5 border border-brand-primary/20 mb-5 space-y-2">
          <p className="text-xs text-brand-muted">
            Didn&apos;t receive the code? Check your spam folder or resend it.
          </p>
          <div className="flex items-center justify-center gap-4 text-xs">
            <button
              type="button"
              onClick={handleResendCode}
              disabled={resendCooldown > 0 || isResending || isVerifying}
              className="inline-flex items-center gap-1 text-brand-primary font-medium hover:underline disabled:opacity-50 disabled:no-underline"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isResending ? 'animate-spin' : ''}`} />
              {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
            </button>
            <span className="text-brand-border">|</span>
            <button
              type="button"
              disabled={isVerifying}
              onClick={() => {
                setEmailSent(false);
                setOtp('');
                setOtpError(null);
              }}
              className="text-brand-muted hover:text-brand-text hover:underline disabled:opacity-50"
            >
              Use another email
            </button>
          </div>
        </div>

        <Link
          href={ROUTES.LOGIN}
          className="text-sm text-brand-primary hover:underline"
        >
          Already verified? Sign in →
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in-up">
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-bold text-brand-text mb-2">Create your account</h1>
        <p className="text-brand-muted">Start creating unforgettable digital celebrations.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="p-3 rounded-xl border border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-500/10 text-xs text-red-600 dark:text-red-400"
          >
            {formError}
          </div>
        )}

        <div className="relative">
          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted" />
          <input
            type="text"
            placeholder="Full name"
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-brand-border bg-brand-surface text-brand-text placeholder:text-brand-muted text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent transition-all"
            {...register('fullName')}
          />
          {errors.fullName && <p className="mt-1 text-xs text-red-500">{errors.fullName.message}</p>}
        </div>

        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted" />
          <input
            type="email"
            placeholder="Email address"
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-brand-border bg-brand-surface text-brand-text placeholder:text-brand-muted text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent transition-all"
            {...register('email')}
          />
          {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
        </div>

        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted" />
          <input
            type={showPassword ? 'text' : 'password'}
            placeholder="Password (min 8 chars, 1 uppercase, 1 number)"
            className="w-full h-11 pl-10 pr-11 rounded-xl border border-brand-border bg-brand-surface text-brand-text placeholder:text-brand-muted text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent transition-all"
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-primary"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
          {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>}
        </div>

        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted" />
          <input
            type={showConfirm ? 'text' : 'password'}
            placeholder="Confirm password"
            className="w-full h-11 pl-10 pr-11 rounded-xl border border-brand-border bg-brand-surface text-brand-text placeholder:text-brand-muted text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent transition-all"
            {...register('confirmPassword')}
          />
          <button
            type="button"
            onClick={() => setShowConfirm(!showConfirm)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-primary"
          >
            {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
          {errors.confirmPassword && <p className="mt-1 text-xs text-red-500">{errors.confirmPassword.message}</p>}
        </div>

        <div>
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 rounded border-brand-border text-brand-primary"
              {...register('agreeToTerms')}
            />
            <span className="text-xs text-brand-muted">
              I agree to the{' '}
              <Link href={ROUTES.TERMS} className="text-brand-primary hover:underline">Terms & Conditions</Link>
              {' '}and{' '}
              <Link href={ROUTES.PRIVACY} className="text-brand-primary hover:underline">Privacy Policy</Link>
            </span>
          </label>
          {errors.agreeToTerms && <p className="mt-1 text-xs text-red-500">{errors.agreeToTerms.message}</p>}
        </div>

        <Button
          type="submit"
          className="w-full btn-primary"
          size="lg"
          loading={isSubmitting}
          disabled={isSubmitting}
        >
          <Sparkles className="w-4 h-4 mr-2" />
          Create Free Account
        </Button>
      </form>

      <div className="mt-6 text-center">
        <p className="text-sm text-brand-muted">
          Already have an account?{' '}
          <Link href={ROUTES.LOGIN} className="text-brand-primary font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
