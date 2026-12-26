import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff, Lock, ShieldCheck, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../../api/axiosClient';
import { useAuth } from '../../hooks/useAuth';
import type { AuthResponse } from '../../types';
import { normalizePhoneInput } from './authHelpers';

export default function Login() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const admin = location.pathname.startsWith('/admin/');
  const returnTo = searchParams.get('returnTo');
  const reduceMotion = useReducedMotion();
  const { completeAuthentication } = useAuth();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [needsPasswordSetup, setNeedsPasswordSetup] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (phone.length !== 10) return toast.error('Enter a valid 10-digit Indian mobile number.');
    if (!password) return toast.error('Enter your password.');

    setBusy(true);
    setNeedsPasswordSetup(false);
    try {
      const endpoint = admin ? '/auth/admin/login' : '/auth/login';
      const response = await api.post<AuthResponse>(endpoint, {
        phone: `+91${phone}`,
        password,
      });
      toast.success(`Welcome back, ${response.data.user.name}.`);
      await completeAuthentication(response.data.user, returnTo);
    } catch (error: any) {
      const errorCode = error?.code ?? error?.details?.code;
      if (errorCode === 'password_not_set') {
        setNeedsPasswordSetup(true);
      }
      toast.error(error?.message ?? 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  };

  const forgotPasswordPath = admin ? '/forgot-password?admin=1' : '/forgot-password';
  const registerPath = returnTo ? `/register?returnTo=${encodeURIComponent(returnTo)}` : '/register';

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
              {admin ? <ShieldCheck /> : <Smartphone />}
            </div>
            <h1 className="text-2xl font-black font-['Outfit']">
              {admin ? 'Administrator sign in' : 'Sign in to your account'}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Enter your registered mobile number and password.
            </p>
          </div>

          {needsPasswordSetup && (
            <div className="mb-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-foreground">
              <p className="font-semibold">Password not set yet</p>
              <p className="text-muted-foreground mt-1">
                This account does not have a password yet.{' '}
                <Link to={forgotPasswordPath} className="text-primary font-semibold hover:underline">
                  Verify via OTP to set your password
                </Link>
                .
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="auth-phone">
                Mobile number
              </label>
              <div className="flex rounded-xl border border-border bg-card focus-within:ring-2 focus-within:ring-primary/40">
                <span className="px-4 py-3 border-r border-border text-sm font-semibold">+91</span>
                <input
                  id="auth-phone"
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
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium" htmlFor="auth-password">
                  Password
                </label>
                <Link to={forgotPasswordPath} className="text-xs font-semibold text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="flex items-center rounded-xl border border-border bg-card focus-within:ring-2 focus-within:ring-primary/40">
                <span className="pl-3.5 text-muted-foreground">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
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

            <button
              disabled={busy || phone.length !== 10 || !password}
              className="w-full flex items-center justify-center gap-2 py-3 gradient-primary text-white rounded-xl font-bold disabled:opacity-50"
            >
              {busy ? 'Signing in…' : <>Sign in <ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>

          {!admin ? (
            <p className="mt-6 pt-5 border-t border-border text-center text-sm text-muted-foreground">
              New to Prem Electronics?{' '}
              <Link to={registerPath} className="font-semibold text-primary hover:underline">
                Create an account
              </Link>
            </p>
          ) : (
            <p className="mt-6 pt-5 border-t border-border text-center text-xs text-muted-foreground">
              Only pre-provisioned, enabled administrator accounts can sign in.{' '}
              <Link to="/login" className="text-primary hover:underline">
                Customer sign in
              </Link>
            </p>
          )}
        </div>
      </motion.div>
    </div>
  );
}
