import React, { useEffect, useState } from 'react';
import { Check, Copy, Crown, ExternalLink, LoaderCircle, X } from 'lucide-react';
import { submitTonTransaction } from '../utils/accountService';

interface PremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
  isPro: boolean;
}

type RegionResult = { country_code?: string; countryCode?: string };

const TON_WALLET_ADDRESS = import.meta.env.VITE_TON_WALLET_ADDRESS?.trim() || '';

function fallbackRegion(): string {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const language = navigator.language.toLowerCase();
  if (timezone === 'Asia/Tehran' || language.startsWith('fa')) return 'IR';
  return 'US';
}

async function detectRegion(): Promise<string> {
  for (const url of ['https://ipwho.is/', 'https://ipapi.co/json/']) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(3500) });
      if (!response.ok) continue;
      const data = await response.json() as RegionResult;
      const code = (data.country_code || data.countryCode || '').toUpperCase();
      if (/^[A-Z]{2}$/.test(code)) return code;
    } catch {
      // Region lookup is best-effort; do not block the storefront on network failures.
    }
  }
  return fallbackRegion();
}

export const PremiumModal: React.FC<PremiumModalProps> = ({ isOpen, onClose, isPro }) => {
  const [region, setRegion] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [transactionHash, setTransactionHash] = useState('');
  const [submissionMessage, setSubmissionMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setRegion(null);
    detectRegion().then((detected) => {
      if (!cancelled) setRegion(detected);
    });
    return () => { cancelled = true; };
  }, [isOpen]);

  if (!isOpen) return null;

  const iranStore = region === 'IR';
  const tonkeeperLink = TON_WALLET_ADDRESS
    ? `ton://transfer/${encodeURIComponent(TON_WALLET_ADDRESS)}`
    : '';

  const copyWallet = async () => {
    if (!TON_WALLET_ADDRESS) return;
    try {
      await navigator.clipboard.writeText(TON_WALLET_ADDRESS);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Clipboard access is unavailable. Copy the wallet address manually.');
    }
  };

  const submitHash = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setSubmissionMessage('');
    try {
      await submitTonTransaction(transactionHash);
      setSubmissionMessage('Transaction hash saved on this device. Pro remains locked until payment is independently verified.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to submit transaction hash.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-labelledby="premium-title" className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-amber-500/30 bg-[#12121A] p-5 text-white shadow-2xl">
        <header className="flex items-start justify-between border-b border-white/10 pb-3">
          <div>
            <h2 id="premium-title" className="flex items-center gap-2 font-gamer text-lg font-bold tracking-wide"><Crown className="h-5 w-5 text-amber-300" /> RAVENXD PRO</h2>
            <p className="text-[11px] text-slate-400">Unlock Pro sensitivity presets and premium features.</p>
          </div>
          <button aria-label="Close Pro plans" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></button>
        </header>

        {isPro ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 text-sm text-emerald-200">Pro access is active on this account or device.</div>
        ) : (
          <>
            <div className="rounded-xl border border-white/10 bg-black/20 p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-amber-200">Pro membership</p>
              {region === null ? (
                <p className="mt-3 flex items-center gap-2 text-xs text-slate-400"><LoaderCircle className="h-4 w-4 animate-spin" /> Selecting your regional storefront…</p>
              ) : iranStore ? (
                <>
                  <p className="mt-2 text-2xl font-bold">IRR · تومان</p>
                  <p className="mt-1 text-sm text-slate-300">ماهیانه ۲۹۹٬۰۰۰ تومان</p>
                  <p className="text-xs text-slate-400">2,990,000 IRR / month</p>
                  <p className="mt-2 text-[10px] text-slate-500">Regional pricing for Iran. Checkout integration can be connected to your preferred Iranian payment provider.</p>
                  <button disabled className="mt-3 w-full rounded-lg border border-amber-500/30 bg-amber-950/20 py-2 text-xs font-bold text-amber-100 opacity-60" title="Payment provider configuration required">IRR CHECKOUT · PAYMENT PROVIDER REQUIRED</button>
                </>
              ) : (
                <>
                  <p className="mt-2 text-2xl font-bold">$4.99 <span className="text-sm font-normal text-slate-400">/ month</span></p>
                  <p className="mt-1 text-xs text-slate-400">Pay the USD plan equivalent in TON through Tonkeeper using the current market rate.</p>
                  {TON_WALLET_ADDRESS ? (
                    <>
                      <label htmlFor="ton-wallet" className="mt-3 block text-[9px] font-bold uppercase tracking-wider text-slate-400">TON WALLET ADDRESS</label>
                      <div className="mt-1 flex gap-2">
                        <input id="ton-wallet" readOnly value={TON_WALLET_ADDRESS} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/40 px-2 py-2 font-mono text-[10px] text-white" />
                        <button aria-label="Copy TON wallet address" onClick={copyWallet} className="rounded-lg border border-white/10 px-3 text-cyan-200">{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}</button>
                      </div>
                      <a href={tonkeeperLink} className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-950/30 py-2 text-xs font-bold text-cyan-100">
                        <ExternalLink className="h-4 w-4" /> OPEN TONKEEPER
                      </a>
                      <form onSubmit={submitHash} className="mt-4 space-y-2 border-t border-white/10 pt-3">
                        <label htmlFor="ton-transaction-hash" className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">TRANSACTION HASH</label>
                        <input id="ton-transaction-hash" autoComplete="off" value={transactionHash} onChange={(event) => setTransactionHash(event.target.value)} placeholder="Paste your TON transaction hash" className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-500/50" />
                        <button disabled={submitting || !transactionHash.trim()} className="w-full rounded-lg border border-violet-500/30 bg-violet-950/30 py-2 text-xs font-bold text-violet-100 disabled:opacity-40">{submitting ? 'SAVING…' : 'SAVE TRANSACTION HASH'}</button>
                        {submissionMessage && <p role="status" className="text-[10px] text-emerald-300">{submissionMessage}</p>}
                      </form>
                    </>
                  ) : (
                    <p className="mt-3 rounded-lg border border-amber-500/20 bg-amber-950/15 p-2 text-[10px] text-amber-200">TON checkout is not configured. Set VITE_TON_WALLET_ADDRESS in the build environment.</p>
                  )}
                </>
              )}
            </div>
            <p className="text-[9px] text-slate-600">Region detection uses an IP country lookup with timezone/language fallback. No GPS permission is requested. A submitted transaction hash is pending review and does not grant Pro access until verified.</p>
          </>
        )}
        {error && <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-950/20 p-2 text-xs text-rose-200">{error}</p>}
      </section>
    </div>
  );
};
