import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, Lock, RefreshCw, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../../api/axiosClient';
import { HoneypotField } from '../../components/shared/HoneypotField';
import { TurnstileWidget } from '../../components/shared/TurnstileWidget';
import { useAuth } from '../../hooks/useAuth';
import type { AuthResponse, OtpChallengeResponse, RegisterOtpRequestPayload } from '../../types';
import { normalizePhoneInput, secondsUntil } from './authHelpers';
import { validateGstin } from '../../lib/gstin';

type Step = 'form' | 'otp';

export default function Register() {
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('returnTo');
  const reduceMotion = useReducedMotion();
  const { completeAuthentication } = useAuth();
  const requestGeneration = useRef(0);

  const [step, setStep] = useState<Step>('form');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [gstin, setGstin] = useState('');
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const [challenge, setChallenge] = useState<OtpChallengeResponse | null>(null);
  const [code, setCode] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!challenge) return;
    const tick = () => setCountdown(secondsUntil(challenge.resendAvailableAt));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [challenge]);

  const requestSignupOtp = async (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) return toast.error('Enter your full name.');
    if (phone.length !== 10) return toast.error('Enter a valid 10-digit Indian mobile number.');
    if (password.length < 8) return toast.error('Password must be at least 8 characters.');
    if (password !== confirmPassword) return toast.error('Passwords do not match.');
    if (gstin.trim()) {
      const gstCheck = validateGstin(gstin);
      if (!gstCheck.valid) return toast.error(gstCheck.error ?? 'Enter a valid 15-character GSTIN.');
    }
    if (!turnstileToken) return toast.error('Please complete the security verification before continuing.');

    const payload: RegisterOtpRequestPayload = {
      name: name.trim(),
      phone: `+91${phone}`,
      password,
      email: email.trim() || undefined,
      turnstileToken,
      website,
    };

    const generation = ++requestGeneration.current;
    setBusy(true);
    try {
      const response = await api.post<OtpChallengeResponse>('/auth/register/request-otp', payload);
      if (generation !== requestGeneration.current) return;
      setChallenge(response.data);
      setCountdown(secondsUntil(response.data.resendAvailableAt));
      setCode('');
      setStep('otp');
      toast.success('OTP sent to verify your mobile number.');
    } catch (error: any) {
      if (generation === requestGeneration.current) {
        toast.error(error?.message ?? 'Could not send verification OTP.');
      }
    } finally {
      if (generation === requestGeneration.current) {
        setBusy(false);
        setTurnstileToken('');
        setTurnstileResetKey((prev) => prev + 1);
      }
    }
  };

  const verifyAndRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!challenge || code.length !== 6) return toast.error('Enter the 6-digit OTP.');

    const generation = ++requestGeneration.current;
    setBusy(true);
    try {
      const response = await api.post<AuthResponse>('/auth/register/verify', {
        challengeId: challenge.challengeId,
        code,
        name: name.trim(),
        password,
        email: email.trim() || undefined,
        marketingConsent,
        whatsappConsent,
      });
      if (generation !== requestGeneration.current) return;
      const cleanGstin = gstin.replace(/\s+/g, '').toUpperCase();
      if (cleanGstin) sessionStorage.setItem('pending_business_gstin', cleanGstin);
      toast.success('Your account is ready.');
      await completeAuthentication(
        response.data.user,
        cleanGstin ? `/account/businesses?setup=1&gstin=${encodeURIComponent(cleanGstin)}` : returnTo,
      );
    } catch (error: any) {
      if (generation === requestGeneration.current) {
        toast.error(error?.message ?? 'OTP verification failed.');
      }
    } finally {
      if (generation === requestGeneration.current) setBusy(false);
    }
  };

  const resend = async () => {
    if (!challenge || countdown > 0 || busy) return;
    const generation = ++requestGeneration.current;
    setBusy(true);
    try {
      const response = await api.post<OtpChallengeResponse>('/auth/register/resend-otp', {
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

  const editDetails = () => {
    requestGeneration.current += 1;
    if (challenge) void api.post('/auth/register/cancel', { challengeId: challenge.challengeId }).catch(() => undefined);
    setChallenge(null);
    setCode('');
    setTurnstileToken('');
    setStep('form');
    setBusy(false);
  };

  const loginPath = returnTo ? `/login?returnTo=${encodeURIComponent(returnTo)}` : '/login';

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
              <UserPlus />
            </div>
            <h1 className="text-2xl font-black font-['Outfit']">
              {step === 'form' ? 'Create your account' : 'Verify mobile number'}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {step === 'form'
                ? 'Sign up with your mobile number and password. We will verify your number via OTP.'
                : `Enter the 6-digit OTP sent to ${challenge?.maskedDestination}.`}
            </p>
          </div>

          {step === 'form' && (
            <form onSubmit={requestSignupOtp} className="space-y-4">
              <label className="block text-sm font-medium">
                Full name
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  placeholder="Enter your full name"
                  className="mt-1.5 w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/40"
                />
              </label>

              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="reg-phone">
                  Mobile number
                </label>
                <div className="flex rounded-xl border border-border bg-card focus-within:ring-2 focus-within:ring-primary/40">
                  <span className="px-4 py-3 border-r border-border text-sm font-semibold">+91</span>
                  <input
                    id="reg-phone"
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
                <label className="block text-sm font-medium mb-1.5" htmlFor="reg-password">
                  Password <span className="text-muted-foreground font-normal">(min 8 characters)</span>
                </label>
                <div className="flex items-center rounded-xl border border-border bg-card focus-within:ring-2 focus-within:ring-primary/40">
                  <span className="pl-3.5 text-muted-foreground">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Create a strong password"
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
                Confirm password
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Re-enter your password"
                  className="mt-1.5 w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/40"
                />
              </label>

              <label className="block text-sm font-medium">
                Email <span className="text-muted-foreground font-normal">(optional, can also be added at checkout)</span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/40"
                />
              </label>

              <label className="block text-sm font-medium">
                GSTIN <span className="text-muted-foreground font-normal">(optional)</span>
                <input
                  value={gstin}
                  onChange={(event) => setGstin(event.target.value.toUpperCase())}
                  maxLength={15}
                  placeholder="Set up company purchasing after sign-up"
                  className="mt-1.5 w-full rounded-xl border border-border bg-card px-4 py-3 font-mono outline-none focus:ring-2 focus:ring-primary/40"
                />
                {(() => {
                  const validation = validateGstin(gstin);
                  if (!validation.normalizedGstin) return null;
                  if (validation.valid) {
                    return (
                      <span className="mt-1 block text-xs text-emerald-500">
                        GSTIN format is valid ({validation.stateName}, Code: {validation.stateCode}). Enter business details after OTP verification.
                      </span>
                    );
                  }
                  if (validation.normalizedGstin.length >= 15) {
                    return <span className="mt-1 block text-xs text-destructive">{validation.error}</span>;
                  }
                  return null;
                })()}
              </label>

              <label className="flex items-start gap-3 rounded-xl border border-border p-3 text-sm">
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(event) => setMarketingConsent(event.target.checked)}
                  className="mt-1"
                />
                <span>
                  <strong className="block">Send me offers by email</strong>
                  <span className="text-muted-foreground">Optional. You can change this later.</span>
                </span>
              </label>

              <label className="flex items-start gap-3 rounded-xl border border-border p-3 text-sm">
                <input
                  type="checkbox"
                  checked={whatsappConsent}
                  onChange={(event) => setWhatsappConsent(event.target.checked)}
                  className="mt-1"
                />
                <span>
                  <strong className="block">Send me updates and offers on WhatsApp</strong>
                  <span className="text-muted-foreground">Optional. You can withdraw consent anytime.</span>
                </span>
              </label>

              <div>
                <HoneypotField value={website} onChange={setWebsite} />
                <TurnstileWidget onTokenChange={setTurnstileToken} resetKey={turnstileResetKey} />
              </div>

              <button
                disabled={busy || name.trim().length < 2 || phone.length !== 10 || password.length < 8 || !confirmPassword || !turnstileToken}
                className="w-full flex items-center justify-center gap-2 py-3 gradient-primary text-white rounded-xl font-bold disabled:opacity-50"
              >
                {busy ? 'Sending OTP…' : <>Verify mobile & continue <ArrowRight className="w-4 h-4" /></>}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={verifyAndRegister} className="space-y-5">
              <label className="block text-sm font-medium" htmlFor="reg-otp-code">
                6-digit OTP
              </label>
              <input
                id="reg-otp-code"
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
                className="w-full flex items-center justify-center gap-2 py-3 gradient-primary text-white rounded-xl font-bold disabled:opacity-50"
              >
                {busy ? 'Creating account…' : <><CheckCircle2 className="w-4 h-4" /> Verify & create account</>}
              </button>
              <div className="flex items-center justify-between gap-3 text-sm">
                <button type="button" onClick={editDetails} className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary">
                  <ArrowLeft className="w-4 h-4" /> Edit details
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

          <p className="mt-6 pt-5 border-t border-border text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link to={loginPath} className="font-semibold text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
