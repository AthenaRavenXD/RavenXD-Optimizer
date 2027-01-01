import React, { useEffect, useMemo, useState } from 'react';
import { Check, Clock3, Crown, Facebook, Mail, X } from 'lucide-react';
import {
  claimFreeTrial,
  finishOAuthRedirect,
  getCurrentAccount,
  getDeviceId,
  getMembership,
  isSupabaseConfigured,
  MembershipStatus,
  RavenAccount,
  signInWithEmail,
  signOut,
  startOAuth,
} from '../utils/accountService';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPremium: () => void;
  onMembershipChange: (membership: MembershipStatus) => void;
}

function formatCountdown(milliseconds: number): string {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  return `${days}d ${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m ${remainingSeconds.toString().padStart(2, '0')}s`;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  onOpenPremium,
  onMembershipChange,
}) => {
  const [account, setAccount] = useState<RavenAccount | null>(null);
  const [membership, setMembership] = useState<MembershipStatus>({
    plan: 'free',
    trialExpiresAt: null,
    trialClaimed: false,
  });
  const [hardwareId, setHardwareId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [countdownNow, setCountdownNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const trialRemaining = useMemo(
    () => membership.trialExpiresAt ? Math.max(0, membership.trialExpiresAt - countdownNow) : 0,
    [membership.trialExpiresAt, countdownNow]
  );

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setAccount(getCurrentAccount());
    setError('');
    Promise.all([getDeviceId(), finishOAuthRedirect()])
      .then(async ([deviceId, oauthAccount]) => {
        if (cancelled) return;
        const currentAccount = oauthAccount || getCurrentAccount();
        setHardwareId(deviceId);
        setAccount(currentAccount);
        const currentMembership = await getMembership(deviceId);
        if (!cancelled) {
          setMembership(currentMembership);
          onMembershipChange(currentMembership);
        }
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Unable to load account information.');
      });
    return () => { cancelled = true; };
  }, [isOpen, onMembershipChange]);

  useEffect(() => {
    if (!isOpen || !membership.trialExpiresAt) return;
    const timer = window.setInterval(() => setCountdownNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, membership.trialExpiresAt]);

  if (!isOpen) return null;

  const updateMembership = (next: MembershipStatus) => {
    setMembership(next);
    onMembershipChange(next);
  };

  const submitEmail = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const nextAccount = await signInWithEmail(email, password, creatingAccount);
      setAccount(nextAccount);
      if (hardwareId) updateMembership(await getMembership(hardwareId));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to authenticate.');
    } finally {
      setBusy(false);
    }
  };

  const activateTrial = async () => {
    setBusy(true);
    setError('');
    try {
      updateMembership(await claimFreeTrial(hardwareId));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to activate the free trial.');
    } finally {
      setBusy(false);
    }
  };

  const handleOAuth = (provider: 'google' | 'facebook') => {
    setError('');
    try {
      startOAuth(provider);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to start sign-in.');
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm" role="presentation">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-modal-title"
        className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-cyan-500/30 bg-[#12121A] p-5 text-white shadow-2xl"
      >
        <header className="flex items-start justify-between border-b border-white/10 pb-3">
          <div>
            <h2 id="account-modal-title" className="font-gamer text-lg font-bold tracking-wide">ACCOUNT & MEMBERSHIP</h2>
            <p className="text-[11px] text-slate-400">Sign in, manage Pro, or start your device-bound trial.</p>
          </div>
          <button aria-label="Close account dialog" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="rounded-xl border border-white/10 bg-black/20 p-3">
          <div className="flex items-center gap-2">
            <Crown className="h-4 w-4 text-amber-300" />
            <span className="text-xs font-bold uppercase tracking-wider">{membership.plan === 'pro' ? 'RavenXD Pro' : 'Free membership'}</span>
          </div>
          {trialRemaining > 0 ? (
            <p className="mt-2 flex items-center gap-2 font-mono text-xs text-emerald-300">
              <Clock3 className="h-4 w-4" /> 3-DAY TRIAL · {formatCountdown(trialRemaining)}
            </p>
          ) : membership.trialClaimed ? (
            <p className="mt-2 text-[10px] text-slate-400">This device’s free-trial claim has been used.</p>
          ) : (
            <p className="mt-2 text-[10px] text-slate-400">One 3-day free trial per device.</p>
          )}
          {hardwareId && <p className="mt-2 truncate font-mono text-[9px] text-slate-600">DEVICE ID · {hardwareId}</p>}
          {!membership.trialClaimed && membership.plan !== 'pro' && (
            <button
              disabled={!hardwareId || busy}
              onClick={activateTrial}
              className="mt-3 w-full rounded-lg bg-gradient-to-r from-cyan-600 to-violet-600 py-2 text-xs font-bold text-white disabled:opacity-40"
            >{busy ? 'ACTIVATING…' : 'ACTIVATE 3-DAY FREE TRIAL'}</button>
          )}
        </div>

        {account ? (
          <div className="space-y-3 rounded-xl border border-emerald-500/20 bg-emerald-950/15 p-3">
            <div className="flex items-center gap-2 text-xs text-emerald-200">
              <Check className="h-4 w-4" />
              <span className="min-w-0 flex-1 truncate">{account.email || 'Signed in with Google'}</span>
            </div>
            <div className="flex gap-2">
              <button onClick={onOpenPremium} className="flex-1 rounded-lg border border-amber-500/30 bg-amber-950/25 py-2 text-[10px] font-bold text-amber-200">VIEW PRO PLANS</button>
              <button
                onClick={() => {
                  signOut();
                  setAccount(null);
                  if (hardwareId) {
                    void getMembership(hardwareId).then(updateMembership).catch((reason: unknown) => {
                      setError(reason instanceof Error ? reason.message : 'Unable to refresh membership.');
                    });
                  }
                }}
                className="rounded-lg border border-white/10 px-3 py-2 text-[10px] text-slate-300"
              >SIGN OUT</button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => handleOAuth('google')} className="rounded-lg border border-white/10 bg-white/5 py-2.5 text-xs font-semibold hover:bg-white/10">Continue with Google</button>
              <button onClick={() => handleOAuth('facebook')} className="flex items-center justify-center gap-2 rounded-lg border border-blue-500/30 bg-blue-950/30 py-2.5 text-xs font-semibold text-blue-100 hover:bg-blue-950/50"><Facebook className="h-4 w-4" /> Facebook</button>
            </div>
            <form onSubmit={submitEmail} className="space-y-2 rounded-xl border border-white/10 p-3">
              <div className="flex items-center justify-between">
                <label htmlFor="account-email" className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300"><Mail className="h-3.5 w-3.5" /> Email</label>
                <button type="button" onClick={() => setCreatingAccount((value) => !value)} className="text-[10px] text-cyan-300">{creatingAccount ? 'Have an account? Sign in' : 'Create account'}</button>
              </div>
              <input id="account-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500/50" />
              <input aria-label="Password" type="password" autoComplete={creatingAccount ? 'new-password' : 'current-password'} required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500/50" />
              <button disabled={busy} className="w-full rounded-lg border border-cyan-500/30 bg-cyan-950/40 py-2 text-xs font-bold text-cyan-100 disabled:opacity-40">{busy ? 'PLEASE WAIT…' : creatingAccount ? 'CREATE ACCOUNT' : 'SIGN IN WITH EMAIL'}</button>
            </form>
            {!isSupabaseConfigured && <p className="text-center text-[10px] text-slate-500">Local sandbox mode: email sign-in stays on this device. OAuth requires Supabase configuration.</p>}
          </div>
        )}

        {error && <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-950/20 p-2 text-xs text-rose-200">{error}</p>}
      </section>
    </div>
  );
};
