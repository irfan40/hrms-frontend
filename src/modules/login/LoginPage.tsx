import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, KeyRound, Lock, ShieldAlert, User } from 'lucide-react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import HuremasoLogo from '../../components/common/HuremasoLogo';
import { ApiError, authApi, getSession, type Session } from '../../services/apiClient';

interface LoginPageProps {
  onLogin: (session: Session) => void;
}

const LETGETIN_APP_URL = (import.meta.env.VITE_LETGETIN_APP_URL || '').replace(/\/$/, '');

const messageFor = (err: unknown): string => {
  if (err instanceof ApiError) {
    if (err.status === 401) return err.code === 'TRIAL_EXPIRED' ? err.message : 'Incorrect username or password.';
    if (err.status === 423) return 'This account is temporarily locked after repeated failed sign-ins. Try again later or ask an administrator.';
    if (err.status === 429) return 'Too many sign-in attempts. Please wait a few minutes and try again.';
    return err.message;
  }
  return 'Could not reach the HR server. Check your connection and try again.';
};

/** Same rule the server enforces: 12–128 characters with at least one letter and one digit. */
const passwordProblem = (pw: string): string | null => {
  if (pw.length < 12) return 'Use at least 12 characters.';
  if (pw.length > 128) return 'Use at most 128 characters.';
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Include at least one letter and one number.';
  return null;
};

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(() =>
    params.get('expired') ? 'Your session has ended. Please sign in again.' : ''
  );
  const [trialExpired, setTrialExpired] = useState('');

  // Forced password change (first sign-in, or after an administrator reset)
  const [pending, setPending] = useState<Session | null>(() => {
    const s = getSession();
    return s?.user.mustChangePassword ? s : null;
  });
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');

  const [verifyingLaunch, setVerifyingLaunch] = useState(() => !!params.get('token'));
  const launchHandled = useRef(false);

  const finish = (session: Session) => {
    if (session.user.mustChangePassword) {
      setPending(session);
      setCurrentPw(password);
      return;
    }
    onLogin(session);
    navigate('/dashboard', { replace: true });
  };

  // LetGetIn hand-off: /login?token=... — the server verifies the token with LetGetIn.
  useEffect(() => {
    const launchToken = params.get('token');
    if (!launchToken || launchHandled.current) return;
    launchHandled.current = true;
    // Remove the token from the address bar and history straight away.
    const next = new URLSearchParams(params);
    next.delete('token');
    setParams(next, { replace: true });

    authApi
      .letgetin(launchToken)
      .then(finish)
      .catch((err) => {
        if (err instanceof ApiError && err.code === 'TRIAL_EXPIRED') setTrialExpired(err.message);
        else setError(messageFor(err));
      })
      .finally(() => setVerifyingLaunch(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!identifier.trim() || !password) {
      setError('Enter your username or email and your password.');
      return;
    }
    setBusy(true);
    try {
      finish(await authApi.login(identifier.trim(), password));
    } catch (err) {
      setError(messageFor(err));
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const problem = passwordProblem(newPw);
    if (problem) return setError(problem);
    if (newPw !== confirmPw) return setError('The new passwords do not match.');
    if (newPw === currentPw) return setError('Choose a password different from the current one.');
    setBusy(true);
    try {
      const session = await authApi.changePassword(currentPw, newPw);
      onLogin(session);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? 'The current password is incorrect.' : messageFor(err));
    } finally {
      setBusy(false);
    }
  };

  const cancelPasswordChange = async () => {
    await authApi.logout();
    setPending(null);
    setPassword('');
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
  };

  if (verifyingLaunch) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center" role="status">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-[#006666]" />
        <p className="text-sm text-slate-600">Signing you in from LetGetIn</p>
      </div>
    );
  }

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <HuremasoLogo size="md" className="!justify-start" />
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center space-y-6 py-12">
        <div className="space-y-2">
          <h1 className="text-[28px] font-medium leading-tight text-slate-900">
            {pending ? 'Set a new password' : 'Sign in'}
          </h1>
          <p className="text-sm text-slate-600">
            {pending
              ? `Signed in as ${pending.user.name || pending.user.username}. Choose a new password to continue`
              : 'Use the account your HR administrator created for you'}
          </p>
        </div>

        {trialExpired && (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-[13px] text-amber-900">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" strokeWidth={1.5} />
              <div>
                <div className="font-medium text-sm">LetGetIn trial expired</div>
                <p className="mt-0.5 leading-relaxed">{trialExpired}</p>
              </div>
            </div>
            {LETGETIN_APP_URL && (
              <a
                href={`${LETGETIN_APP_URL}/recruiter/huremaso`}
                className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-[#004848] text-sm font-medium text-white transition-colors hover:bg-[#003a3a]"
              >
                Manage your subscription on LetGetIn
              </a>
            )}
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-[13px] text-rose-800">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        {notice && !error && (
          <div role="status" className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-[13px] text-slate-700">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#006666]" strokeWidth={1.5} />
            <span>{notice}</span>
          </div>
        )}

        {pending ? (
          <form onSubmit={handleChangePassword} className="space-y-4" noValidate>
            <Input
              label="Current password"
              type="password"
              autoComplete="current-password"
              required
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              icon={<Lock className="h-4 w-4 text-slate-400" strokeWidth={1.5} />}
            />
            <Input
              label="New password"
              type="password"
              autoComplete="new-password"
              required
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              icon={<KeyRound className="h-4 w-4 text-slate-400" strokeWidth={1.5} />}
            />
            <Input
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              icon={<KeyRound className="h-4 w-4 text-slate-400" strokeWidth={1.5} />}
            />
            <p className="text-xs text-slate-500">At least 12 characters, with at least one letter and one number</p>
            <Button type="submit" className="w-full" isLoading={busy}>
              Save password and continue
            </Button>
            <button
              type="button"
              onClick={cancelPasswordChange}
              className="h-9 w-full rounded-lg text-sm text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              Sign out
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignIn} className="space-y-4" noValidate>
            <Input
              label="Username or email"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              icon={<User className="h-4 w-4 text-slate-400" strokeWidth={1.5} />}
            />
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              icon={<Lock className="h-4 w-4 text-slate-400" strokeWidth={1.5} />}
            />
            <Button type="submit" className="w-full" isLoading={busy}>
              Sign in
            </Button>
            <p className="text-[13px] text-slate-500">Forgot your password? Ask your HR administrator to reset it.</p>
          </form>
        )}
      </div>
        <p className="font-mono text-xs text-slate-400">HUREMASO HR Portal</p>
      </div>

      <aside className="relative hidden overflow-hidden bg-[#004848] lg:flex lg:flex-col lg:justify-between lg:p-12" aria-hidden="true">
        <p className="max-w-md text-[28px] font-normal leading-snug text-white">
          People records, payroll, attendance and hiring, kept in one place
        </p>
        <TimeCard />
      </aside>
    </div>
  );
};

/** The time card: the world this product comes from, set like a stamped record. */
const TimeCard: React.FC = () => {
  const days = [
    { d: 'Mon', in: '08:58', out: '17:34' },
    { d: 'Tue', in: '09:04', out: '17:41' },
    { d: 'Wed', in: '08:51', out: '18:02' },
    { d: 'Thu', in: '09:00', out: '17:30' },
    { d: 'Fri', in: '08:47', out: null },
  ];
  return (
    <div className="ml-auto w-full max-w-[360px] rotate-[-2deg] rounded-md bg-[#f7f4ee] p-6 text-[#1f1b16] shadow-[0_24px_48px_rgba(0,0,0,0.28)]">
      <div className="flex items-baseline justify-between border-b border-[#1f1b16]/15 pb-3">
        <span className="text-sm font-medium">Time card</span>
        <span className="font-mono text-xs text-[#5e554a]">Week 52</span>
      </div>
      <table className="mt-2 w-full font-mono text-[13px]">
        <thead>
          <tr className="text-left text-xs text-[#7b7266]">
            <th className="py-2 font-normal">Day</th>
            <th className="py-2 font-normal">In</th>
            <th className="py-2 text-right font-normal">Out</th>
          </tr>
        </thead>
        <tbody>
          {days.map((r) => (
            <tr key={r.d} className="border-t border-dashed border-[#1f1b16]/15">
              <td className="py-2 font-sans text-[#5e554a]">{r.d}</td>
              <td className="py-2 text-[#004848]">{r.in}</td>
              <td className="py-2 text-right">{r.out ?? <span className="text-[#7b7266]">—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default LoginPage;
