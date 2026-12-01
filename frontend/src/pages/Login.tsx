import { useState } from 'react';
import { useNavigate } from 'react-router';
import { supabase } from '../lib/supabase';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { PageTitle } from '../components/PageTitle';
import { ThemeToggle } from '../components/ThemeToggle';
import { ArrowLeft, Building2, CheckCircle2, Mail, User } from 'lucide-react';

type AuthMode = 'login' | 'register' | 'forgot_password';
type PortalRole = 'HOSPITAL' | 'PATIENT';

const PREVIEW_LINES = [
  { item: 'Laparoscopic Appendectomy', amount: '₹85,000', flag: 'OK', tone: 'text-moss' },
  { item: 'Anesthesia', amount: '₹18,000', flag: 'OK', tone: 'text-moss' },
  { item: 'Anesthesia (repeat entry)', amount: '₹18,000', flag: 'Duplicate', tone: 'text-vermilion' },
  { item: 'Cosmetic Scar Revision', amount: '₹32,000', flag: 'Not covered', tone: 'text-amber-ink' },
];

export function Login() {
  const navigate = useNavigate();
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  // Only tailors the hints on the registration form. The account's real role
  // is chosen once on the setup screen and kept by the backend.
  const [portalRole, setPortalRole] = useState<PortalRole>('HOSPITAL');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  // Why the last attempt failed. It stays on the form until the next attempt or a change of tab.
  const [formError, setFormError] = useState('');
  const registering = authMode === 'register';

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return setFormError('Please enter your registered email address.');
    setFormError('');
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setResetSent(true);
      toast.success('Password reset link sent to your email');
    } catch (err: any) {
      setFormError(err.message || 'Failed to send password reset email.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setLoading(true);

    try {
      if (authMode === 'login') {
        const { error, data } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        if (!data.session) return setFormError('Unable to establish session. Please verify your email.');
        toast.success('Signed in');
      } else {
        const { error, data } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) throw error;

        // With email confirmation on, Supabase answers an already-registered
        // address with a user that has no identities, and sends no email.
        if (data.user && data.user.identities?.length === 0) {
          setAuthMode('login');
          setFormError('An account with this email already exists. Sign in, or reset your password.');
          return;
        }
        if (!data.session) {
          toast.success('Account created. Check your email to confirm before signing in.');
          setAuthMode('login');
          return;
        }
        toast.success('Account created');
      }

      navigate('/dashboard');
    } catch (err: any) {
      setFormError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex relative bg-paper">
      <PageTitle>Sign in</PageTitle>

      {/* Left Form */}
      <div className="w-full lg:w-7/12 flex flex-col justify-center p-6 md:p-12 relative">
        <div className="absolute top-6 right-6 z-20">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-md mx-auto space-y-8">
          <div className="space-y-2">
            <div className="font-serif text-3xl text-pine-deep flex items-center gap-2">
              <span>CareClaim</span>
              <span className="theme-fixed text-bone bg-pine px-1.5 py-0.5 rounded text-sm font-mono font-medium">
                AI
              </span>
            </div>
            <p className="text-sm text-ink-soft leading-relaxed">
              Hospital discharge claim adjudication, line-item rate auditing, and patient dispute review.
            </p>
          </div>

          {authMode === 'forgot_password' ? (
            <div className="space-y-6">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setResetSent(false);
                  setFormError('');
                }}
                className="inline-flex items-center gap-2 text-xs font-medium text-ink-soft hover:text-pine transition-colors cursor-pointer"
              >
                <ArrowLeft size={16} strokeWidth={1.5} /> Back to sign in
              </button>

              <div className="space-y-1">
                <h1 className="text-2xl font-serif text-pine-deep">Reset password</h1>
                <p className="text-sm text-ink-soft leading-relaxed">
                  Enter your registered email address and we will send a recovery link.
                </p>
              </div>

              {resetSent ? (
                <div className="bg-bone border border-rule rounded-xl p-6 text-center space-y-3">
                  <CheckCircle2 size={24} strokeWidth={1.5} className="text-moss mx-auto" />
                  <div className="font-medium text-pine-deep">Check your inbox</div>
                  <p className="text-sm text-ink-soft">
                    We sent a recovery link to <span className="font-mono text-ink">{email}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setResetSent(false);
                      setFormError('');
                    }}
                    className="btn btn-primary w-full mt-2"
                  >
                    Return to sign in
                  </button>
                </div>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <label htmlFor="reset-email" className="field-label">
                      Account email
                    </label>
                    <div className="relative">
                      <Mail size={16} strokeWidth={1.5} className="absolute left-3 top-2.5 text-ink-soft pointer-events-none" />
                      <input
                        id="reset-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@hospital.org"
                        className="field pl-9"
                        required
                      />
                    </div>
                  </div>

                  {formError && <p role="alert" className="form-error">{formError}</p>}
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn btn-primary w-full h-10"
                  >
                    {loading ? 'Sending link…' : 'Send reset link'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Segmented Switcher */}
              <div className="bg-bone border border-rule p-1 rounded-lg grid grid-cols-2 gap-1">
                <button
                  type="button"
                  aria-pressed={authMode === 'login'}
                  onClick={() => { setAuthMode('login'); setFormError(''); }}
                  className={`tab text-center ${authMode === 'login' ? 'tab-active' : ''}`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  aria-pressed={authMode === 'register'}
                  onClick={() => { setAuthMode('register'); setFormError(''); }}
                  className={`tab text-center ${authMode === 'register' ? 'tab-active' : ''}`}
                >
                  Register
                </button>
              </div>

              {registering && (
                <div className="space-y-2">
                  <div className="text-xs font-medium text-ink-soft">Account type</div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      aria-pressed={portalRole === 'HOSPITAL'}
                      onClick={() => setPortalRole('HOSPITAL')}
                      className={`p-3 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
                        portalRole === 'HOSPITAL'
                          ? 'border-pine bg-pine/5'
                          : 'border-rule bg-bone hover:border-ink-soft/40'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Building2 size={16} strokeWidth={1.5} className={portalRole === 'HOSPITAL' ? 'text-pine' : 'text-ink-soft'} />
                        <span className={`text-sm font-medium ${portalRole === 'HOSPITAL' ? 'text-pine-deep' : 'text-ink'}`}>
                          Hospital
                        </span>
                      </div>
                      <p className="text-xs text-ink-soft">Billing teams and adjudication</p>
                    </button>

                    <button
                      type="button"
                      aria-pressed={portalRole === 'PATIENT'}
                      onClick={() => setPortalRole('PATIENT')}
                      className={`p-3 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
                        portalRole === 'PATIENT'
                          ? 'border-pine bg-pine/5'
                          : 'border-rule bg-bone hover:border-ink-soft/40'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <User size={16} strokeWidth={1.5} className={portalRole === 'PATIENT' ? 'text-pine' : 'text-ink-soft'} />
                        <span className={`text-sm font-medium ${portalRole === 'PATIENT' ? 'text-pine-deep' : 'text-ink'}`}>
                          Patient
                        </span>
                      </div>
                      <p className="text-xs text-ink-soft">Review bills and dispute lines</p>
                    </button>
                  </div>
                  <p className="text-xs text-ink-soft">
                    {portalRole === 'PATIENT'
                      ? 'Next step: link your policy number (e.g. STAR-402-GOLD) and patient ID (PAT-1001).'
                      : 'Next step: choose your hospital queue and enter the staff access code.'}
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="auth-email" className="field-label">
                    {!registering ? 'Email' : portalRole === 'HOSPITAL' ? 'Hospital or work email' : 'Personal email'}
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={registering && portalRole === 'PATIENT' ? 'patient@example.com' : 'doctor@hospital.org'}
                    className="field"
                    required
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label htmlFor="auth-password" className="field-label mb-0">
                      Password
                    </label>
                    {authMode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('forgot_password');
                          setResetSent(false);
                          setFormError('');
                        }}
                        className="text-xs text-pine hover:underline font-medium cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    id="auth-password"
                    type="password"
                    autoComplete={registering ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="field"
                    required
                  />
                </div>

                {formError && <p role="alert" className="form-error">{formError}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary w-full h-10"
                >
                  {loading ? 'Processing…' : registering ? 'Create account' : 'Sign in'}
                </button>
              </form>

              {/* Quiet sample credentials helper */}
              <div className="pt-4 border-t border-rule space-y-2.5">
                <div className="flex items-center justify-between text-xs text-ink-soft">
                  <span>Sample credentials</span>
                  <span className="font-mono">CareClaim2026!</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPortalRole('HOSPITAL');
                      setEmail('doctor.demo@careclaim.org');
                      setPassword('CareClaim2026!');
                      toast.info('Filled hospital sample email');
                    }}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-rule bg-bone hover:border-pine/50 text-left transition-colors duration-150 cursor-pointer"
                  >
                    <Building2 size={16} strokeWidth={1.5} className="text-ink-soft shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-ink truncate">Hospital staff</div>
                      <div className="text-xs font-mono text-ink-soft truncate">doctor.demo</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPortalRole('PATIENT');
                      setEmail('patient.demo@careclaim.org');
                      setPassword('CareClaim2026!');
                      toast.info('Filled patient sample email');
                    }}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-rule bg-bone hover:border-pine/50 text-left transition-colors duration-150 cursor-pointer"
                  >
                    <User size={16} strokeWidth={1.5} className="text-ink-soft shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-ink truncate">Patient</div>
                      <div className="text-xs font-mono text-ink-soft truncate">patient.demo</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Composition: Settlement Preview */}
      <div className="theme-fixed hidden lg:flex w-5/12 bg-pine-deep items-center justify-center p-10">
        <div className="w-full max-w-md space-y-6 text-bone">
          <div className="space-y-2">
            <h2 className="text-3xl font-serif leading-tight">
              Every line item verified before discharge
            </h2>
            <p className="text-sm text-bone/75 leading-relaxed">
              Bills are audited against policy exclusions and reference rates, then reconciled in code so payouts are always exact.
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="bg-paper text-ink rounded-xl p-5 border border-rule space-y-4"
          >
            <div className="flex justify-between items-center border-b border-rule pb-3">
              <div>
                <div className="text-xs text-ink-soft">Sample settlement</div>
                <div className="font-mono text-sm font-medium text-pine-deep">STAR-402-GOLD · K35.80</div>
              </div>
              <span className="rounded-md border border-amber/40 bg-amber/10 text-amber-ink px-2 py-0.5 text-xs font-mono font-medium">
                Partial
              </span>
            </div>

            <ul className="space-y-2.5 text-xs font-mono">
              {PREVIEW_LINES.map((row) => (
                <li key={row.item} className="flex items-center justify-between gap-3">
                  <span className="font-sans text-ink truncate">{row.item}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`${row.tone}`}>{row.flag}</span>
                    <span className="tabular-nums font-medium text-ink">{row.amount}</span>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-rule pt-3 space-y-1.5 text-xs font-mono">
              <div className="flex justify-between text-ink-soft">
                <span className="font-sans">Total billed</span>
                <span className="tabular-nums">₹1,53,000</span>
              </div>
              <div className="flex justify-between text-vermilion">
                <span className="font-sans">Flagged and excluded</span>
                <span className="tabular-nums">− ₹50,000</span>
              </div>
              <div className="flex justify-between text-ink-soft">
                <span className="font-sans">Copay (10%)</span>
                <span className="tabular-nums">− ₹10,300</span>
              </div>
              <div className="flex justify-between text-pine-deep font-medium border-t border-rule pt-2 text-sm">
                <span className="font-sans">Approved payout</span>
                <span className="tabular-nums">₹92,700</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
