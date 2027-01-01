import React from 'react';
import { Capacitor } from '@capacitor/core';
import { Trophy, Zap, Smartphone, Sparkles, UserRound } from 'lucide-react';
import { AppSettings } from '../types';
import { RavenPrivilegeMode } from '../utils/ravenNative';

interface HeaderProps {
  settings: AppSettings;
  onToggleTournament: () => void;
  combatScore: number;
  phoneFrameView: boolean;
  onTogglePhoneFrame: () => void;
  onOpenPublish?: () => void;
  privilegeMode: RavenPrivilegeMode;
  onOpenAccount: () => void;
  isPro: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  onToggleTournament,
  phoneFrameView,
  onTogglePhoneFrame,
  onOpenPublish,
  privilegeMode,
  onOpenAccount,
  isPro,
}) => {
  return (
    <header className="px-4 pt-3 pb-2 border-b border-white/5 bg-[#0A0A0F]/90 backdrop-blur sticky top-0 z-30">
      {!Capacitor.isNativePlatform() && (
      <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono mb-1.5 px-0.5">
        <div className="flex items-center gap-2">
          <span>22:36</span>
          <span className="text-[10px] bg-rose-500/20 text-rose-400 px-1 rounded font-sans font-semibold">4.02 KB/s</span>
          <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-1 rounded font-sans font-semibold">VPN 4G</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-mono font-bold tracking-wider px-2 py-1 rounded border border-cyan-500/30 bg-cyan-950/30 text-cyan-300">{privilegeMode.toUpperCase()}</span>
          <button
            onClick={onOpenPublish}
            title="Install App or Export APK"
            className="flex items-center gap-1 text-[10px] text-emerald-400 hover:text-emerald-300 px-1.5 py-0.5 rounded bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-500/30 transition-colors font-sans font-semibold"
          >
            <span>INSTALL / APK</span>
          </button>
          <button
            onClick={onTogglePhoneFrame}
            title={phoneFrameView ? "Switch to Wide Responsive View" : "Switch to Mobile Phone View"}
            className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-white px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/10 transition-colors"
          >
            <Smartphone className="w-2.5 h-2.5 text-cyan-400" />
            <span>{phoneFrameView ? "Phone Frame" : "Wide View"}</span>
          </button>
          <span>41%</span>
        </div>
      </div>

      )}

      {/* Main Header Brand Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src="/assets/aistudio/IMG_20261109_232825_12f6f1f8.png"
            alt="RavenXD App Icon"
            className="w-9 h-9 rounded-xl object-contain bg-black/60 border border-cyan-500/30 p-1 shadow-md shadow-cyan-500/20"
          />
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="font-gamer text-2xl font-bold tracking-wider italic text-white flex items-center gap-1">
                Raven<span className="text-rose-500">XD</span>
              </h1>
              <span className="text-[10px] text-rose-400/90 font-mono px-1.5 py-0.2 border border-rose-500/30 rounded bg-rose-950/40">
                v2.0
              </span>
            </div>
            <p className="text-[11px] text-slate-400 italic -mt-0.5 font-medium">Universal Gaming Engine</p>
          </div>
        </div>

        {/* Status badges */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenAccount}
            className={`flex items-center gap-1 rounded-md border px-2.5 py-1 text-[10px] font-bold transition-colors ${
              isPro
                ? 'border-amber-500/30 bg-amber-950/30 text-amber-200'
                : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
            }`}
            aria-label="Open account and membership"
          >
            <UserRound className="h-3.5 w-3.5" />
            <span>{isPro ? 'PRO' : 'ACCOUNT'}</span>
          </button>
          <button
            onClick={onToggleTournament}
            className={`flex items-center gap-1 text-xs font-gamer font-semibold tracking-wide px-2.5 py-1 rounded-md transition-all ${
              settings.tournamentMode
                ? 'bg-gradient-to-r from-rose-600 to-cyan-500 text-white shadow-lg shadow-rose-500/30 border border-white/20'
                : 'bg-white/5 text-slate-400 hover:text-white border border-white/10 hover:border-white/20'
            }`}
          >
            <Trophy className={`w-3.5 h-3.5 ${settings.tournamentMode ? 'text-amber-300' : 'text-slate-400'}`} />
            <span>TOURNEY</span>
          </button>

          <div className={`flex items-center gap-1 text-xs font-gamer font-semibold tracking-wide px-2.5 py-1 rounded-md border ${
            settings.isBoosted
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-400'
              : 'bg-white/5 border-white/10 text-slate-400'
          }`}>
            <Zap className={`w-3.5 h-3.5 ${settings.isBoosted ? 'text-emerald-400 animate-pulse' : 'text-slate-500'}`} />
            <span>{settings.isBoosted ? 'ACTIVE' : 'IDLE'}</span>
          </div>
        </div>
      </div>
    </header>
  );
};
