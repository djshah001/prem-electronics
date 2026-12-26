import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Lock, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../../api/axiosClient';
import { HoneypotField } from '../../components/shared/HoneypotField';
import { TurnstileWidget } from '../../components/shared/TurnstileWidget';
import type { ForgotPasswordOtpRequestPayload, OtpChallengeResponse, ResetOtpVerifyResponse } from '../../types';
import { normalizePhoneInput, secondsUntil } from './authHelpers';

type Step = 'phone' | 'otp' | 'reset';

export default function ForgotPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const admin = searchParams.get('admin') === '1';
  const endpoints = admin ? '/auth/admin/forgot-password' : '/auth/forgot-password';
  const loginPath = admin ? '/admin/login' : '/login';
  const reduceMotion = useReducedMotion();
  const requestGeneration = useRef(0);

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [challenge, setChallenge] = useState<OtpChallengeResponse | null>(null);
  const [code, setCode] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [resetToken, setResetToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!challenge) return;
    const tick = () => setCountdown(secondsUntil(challenge.resendAvailableAt));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [challenge]);

  const requestOtp = async (event: React.FormEvent) => {
    event.preventDefault();
    if (phone.length !== 10) return toast.error('Enter a valid 10-digit Indian mobile number.');
    if (!turnstileToken) return toast.error('Please complete the security verification before requesting an OTP.');

    const payload: ForgotPasswordOtpRequestPayload = {
      phone: `+91${phone}`,
      turnstileToken,
      website,
    };

    const generation = ++requestGeneration.current;
    setBusy(true);
    try {
      const response = await api.post<OtpChallengeResponse>(`${endpoints}/request-otp`, payload);
      if (generation !== requestGeneration.current) return;
      setChallenge(response.data);
      setCountdown(secondsUntil(response.data.resendAvailableAt));
      setCode('');
      setStep('otp');
      toast.success('If an eligible account exists, an OTP has been sent.');
    } catch (error: any) {
      if (generation === requestGeneration.current) toast.error(error?.message ?? 'Could not request OTP.');
    } finally {
      if (generation === requestGeneration.current) {
        setBusy(false);
        setTurnstileToken('');
        setTurnstileResetKey((prev) => prev + 1);
      }
    }
  };

  const verifyOtp = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!challenge || code.length !== 6) return toast.error('Enter the 6-digit OTP.');
    const generation = ++requestGeneration.current;
    setBusy(true);
    try {
      const response = await api.post<ResetOtpVerifyResponse>(`${endpoints}/verify-otp`, {
        challengeId: challenge.challengeId,
        code,
      });
      if (generation !== requestGeneration.current) return;
      setResetToken(response.data.resetToken);
      setCode('');
      setStep('reset');
      toast.success('Phone verified. Enter your new password.');
    } catch (error: any) {
      if (generation === requestGeneration.current) toast.error(error?.message ?? 'OTP verification failed.');
    } finally {
      if (generation === requestGeneration.current) setBusy(false);
    }
  };

  const resend = async () => {
    if (!challenge || countdown > 0 || busy) return;
    const generation = ++requestGeneration.current;
    setBusy(true);
    try {
      const response = await api.post<OtpChallengeResponse>(`${endpoints}/resend-otp`, {
        challengeId: challenge.challengeId,
      });
      if (generation !== requestGeneration.current) return;
      setChallenge(response.data);
      setCountdown(secondsUntil(response.data.resendAvailableAt));
      toast.success('OTP resend requested.');
    } catch (error: any) {
      if (generation === requestGeneration.current) toast.error(error?.message ?? 'Could not resend OTP.');
    } finally {
      if (generation === requestGeneration.current) setBusy(false);
    }
  };

  const changeNumber = () => {
    requestGeneration.current += 1;
    if (challenge) void api.post(`${endpoints}/cancel`, { challengeId: challenge.challengeId }).catch(() => undefined);
    setChallenge(null);
    setCode('');
    setTurnstileToken('');
    setStep('phone');
    setBusy(false);
  };

  const submitNewPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!resetToken) return toast.error('Verification expired. Request a new OTP.');
    if (password.length < 8) return toast.error('Password must be at least 8 characters.');
    if (password !== confirmPassword) return toast.error('Passwords do not match.');

    setBusy(true);
    try {
      await api.post(`${endpoints}/reset`, { resetToken, password });
      toast.success('Password updated successfully. Please sign in.');
      navigate(loginPath, { replace: true });
    } catch (error: any) {
      toast.error(error?.message ?? 'Could not reset password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_30%_25%,color-mix(in_srgb,var(--primary)_12%,transparent),transparent_34%),radial-gradient(circle_at_75%_75%,color-mix(in_srgb,var(--primary)_8%,transparent),transparent_30%)]" />
      <motion.div initial={reduceMotion ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center justify-center gap-3">
            <img src="/Symbol.jpg" alt="Prem Electronics logo" className="h-12 w-12 object-contain" />
            <span className="font-black text-2xl font-['Outfit']">
              <span className="gradient-text">Prem</span> Electronics
            </span>
          </Link>
        </div>

        <div className="glass rounded-3xl border border-border p-6 sm:p-8" aria-live="polite">
          <div className="mb-6">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary grid place-items-center mb-4">
              <KeyRound />
            </div>
            <h1 className="text-2xl font-black font-['Outfit']">
              {step === 'reset' ? 'Set new password' : admin ? 'Reset administrator password' : 'Reset your password'}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {step === 'phone'
                ? 'Enter your registered mobile number to receive a verification OTP.'
                : step === 'otp'
                  ? `Enter the 6-digit OTP sent to ${challenge?.maskedDestination}.`
                  : 'Your phone is verified. Choose a new password for your account.'}
            </p>
          </div>

          {step === 'phone' && (
            <form onSubmit={requestOtp} className="space-y-5">
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="fp-phone">
                  Mobile number
                </label>
                <div className="flex rounded-xl border border-border bg-card focus-within:ring-2 focus-within:ring-primary/40">
                  <span className="px-4 py-3 border-r border-border text-sm font-semibold">+91</span>
                  <input
                    id="fp-phone"
                    autoFocus
                    autoComplete="tel-national"
                    inputMode="numeric"
                    value={phone}
                    onChange={(event) => setPhone(normalizePhoneInput(event.target.value))}
                    placeholder="98765 43210"
                    className="min-w-0 flex-1 bg-transparent px-4 py-3 outline-none"
                  />
                </div>
              </div>
              <div>
                <HoneypotField value={website} onChange={setWebsite} />
                <TurnstileWidget onTokenChange={setTurnstileToken} resetKey={turnstileResetKey} />
              </div>
              <button
                disabled={busy || phone.length !== 10 || !turnstileToken}
                className="w-full flex items-center justify-center gap-2 py-3 gradient-primary text-white rounded-xl font-bold disabled:opacity-50"
              >
                {busy ? 'Sending OTP…' : <>Send OTP <ArrowRight className="w-4 h-4" /></>}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={verifyOtp} className="space-y-5">
              <label className="block text-sm font-medium" htmlFor="fp-otp-code">
                6-digit OTP
              </label>
              <input
                id="fp-otp-code"
                autoFocus
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full rounded-xl border border-border bg-card px-4 py-3 text-center text-2xl font-bold tracking-[0.45em] outline-none focus:ring-2 focus:ring-primary/40"
              />
              <button
                disabled={busy || code.length !== 6}
                className="w-full py-3 gradient-primary text-white rounded-xl font-bold disabled:opacity-50"
              >
                {busy ? 'Verifying…' : 'Verify OTP'}
              </button>
              <div className="flex items-center justify-between gap-3 text-sm">
                <button type="button" onClick={changeNumber} className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary">
                  <ArrowLeft className="w-4 h-4" /> Change number
                </button>
                <button
                  type="button"
                  onClick={resend}
                  disabled={busy || countdown > 0}
                  className="inline-flex items-center gap-1 text-primary disabled:text-muted-foreground"
                >
                  <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
                  {countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={submitNewPassword} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="fp-password">
                  New password <span className="text-muted-foreground font-normal">(min 8 characters)</span>
                </label>
                <div className="flex items-center rounded-xl border border-border bg-card focus-within:ring-2 focus-within:ring-primary/40">
                  <span className="pl-3.5 text-muted-foreground">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    id="fp-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter new password"
                    className="min-w-0 flex-1 bg-transparent px-3 py-3 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="pr-3.5 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="block text-sm font-medium">
                Confirm new password
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Re-enter new password"
                  className="mt-1.5 w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/40"
                />
              </label>

              <button
                disabled={busy || password.length < 8 || !confirmPassword}
                className="w-full flex items-center justify-center gap-2 py-3 gradient-primary text-white rounded-xl font-bold disabled:opacity-50"
              >
                {busy ? 'Updating…' : <><CheckCircle2 className="w-4 h-4" /> Update password</>}
              </button>
            </form>
          )}

          <p className="mt-6 pt-5 border-t border-border text-center text-sm text-muted-foreground">
            Remember your password?{' '}
            <Link to={loginPath} className="font-semibold text-primary hover:underline">
              Back to sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
