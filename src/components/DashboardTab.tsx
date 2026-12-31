import React from 'react';
import { Cpu, HardDrive, Gauge, Thermometer, ArrowDown, ArrowUpDown, AlertCircle, Zap, Trophy, CheckCircle2, Sliders } from 'lucide-react';
import { LivePerformanceMetrics, AppSettings } from '../types';
import { RavenDeviceTelemetry, RavenPrivilegeMode } from '../utils/ravenNative';

interface DashboardTabProps {
  metrics: LivePerformanceMetrics;
  systemTelemetry: RavenDeviceTelemetry | null;
  privilegeMode: RavenPrivilegeMode;
  settings: AppSettings;
  pointerSpeed: number;
  touchSensitivity: number;
  combatScore: number;
  onBoostClick: () => void;
  onTournamentToggle: () => void;
  onEmergencyFix: () => void;
  onOpenFloatingPanel: () => void;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  metrics,
  systemTelemetry,
  privilegeMode,
  settings,
  pointerSpeed,
  touchSensitivity,
  combatScore,
  onBoostClick,
  onTournamentToggle,
  onEmergencyFix,
  onOpenFloatingPanel,
}) => {
  // Arc calculation for Combat Score ring (0-100)
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (combatScore / 100) * circumference;

  return (
    <div className="space-y-4 pb-20 animate-fadeIn">
      {/* Central Combat Score Cyber Gauge Card */}
      <div className="relative overflow-hidden rounded-2xl bg-[#12121A] border border-white/5 p-4 cyber-grid shadow-xl">
        {/* Subtle decorative circuit lines */}
        <div className="absolute top-2 right-2 flex items-center gap-1 font-mono text-[9px] text-cyan-400/70 border border-cyan-500/20 px-1.5 py-0.5 rounded bg-cyan-950/20">
          <span>05/H</span>
          <span className="text-rose-400">00 5</span>
          <span className="text-amber-400">048</span>
        </div>

        <div className="flex flex-col items-center justify-center pt-2 pb-1">
          {/* Circular SVG Gauge */}
          <div className="relative w-44 h-44 flex items-center justify-center">
            {/* Background Circuit Halo */}
            <div className="absolute inset-0 rounded-full border border-dashed border-rose-500/20 animate-spin" style={{ animationDuration: '40s' }}></div>
            <div className="absolute inset-3 rounded-full border border-cyan-500/15"></div>

            <svg className="w-40 h-40 transform -rotate-90">
              {/* Background Track */}
              <circle
                cx="80"
                cy="80"
                r={radius}
                className="stroke-[#1D1E2C]"
                strokeWidth="7"
                fill="transparent"
              />
              {/* Progress Arc */}
              <circle
                cx="80"
                cy="80"
                r={radius}
                stroke={settings.isBoosted ? "url(#combatGradient)" : "#F43F5E"}
                strokeWidth="8"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
                className="transition-all duration-1000 ease-out"
              />
              <defs>
                <linearGradient id="combatGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#06B6D4" />
                  <stop offset="50%" stopColor="#FF2A5F" />
                  <stop offset="100%" stopColor="#F43F5E" />
                </linearGradient>
              </defs>
            </svg>

            {/* Inner Center Score Display */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-gamer text-5xl font-bold tracking-tight text-white drop-shadow-[0_0_12px_rgba(244,63,94,0.4)]">
                {combatScore}
              </span>
              <span className="font-gamer text-[11px] font-semibold tracking-widest text-slate-400 uppercase -mt-1">
                COMBAT SCORE
              </span>
            </div>
          </div>

          {/* Triplet Sub-Metrics */}
          <div className="grid grid-cols-3 gap-1 w-full max-w-xs text-center mt-2 pt-2 border-t border-white/5">
            <div>
              <div className="font-mono text-sm font-bold text-cyan-400">{metrics.touchLatency}ms</div>
              <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">LATENCY</div>
            </div>
            <div>
              <div className="font-mono text-sm font-bold text-rose-400">{pointerSpeed}%</div>
              <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">SPEED</div>
            </div>
            <div>
              <div className="font-mono text-sm font-bold text-amber-400">{touchSensitivity}%</div>
              <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">SENSITIVITY</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Dual Action Buttons */}
      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3">
        <button
          onClick={onBoostClick}
          className={`flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl font-gamer text-sm font-bold tracking-wider transition-all shadow-lg active:scale-95 ${
            settings.isBoosted
              ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-emerald-500/25 ring-1 ring-emerald-300/30'
              : 'bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white shadow-rose-600/30'
          }`}
        >
          {settings.isBoosted ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-white" />
              <span>BOOSTED</span>
            </>
          ) : (
            <>
              <Zap className="w-4 h-4 text-white animate-pulse" />
              <span>TAP TO BOOST</span>
            </>
          )}
        </button>

        <button
          onClick={onTournamentToggle}
          className={`flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl font-gamer text-sm font-bold tracking-wider transition-all shadow-lg active:scale-95 ${
            settings.tournamentMode
              ? 'bg-gradient-to-r from-rose-600 via-purple-600 to-cyan-500 text-white shadow-cyan-500/25 ring-1 ring-cyan-300/40'
              : 'bg-[#181926] hover:bg-[#202133] text-slate-300 border border-white/10'
          }`}
        >
          <Trophy className={`w-4 h-4 ${settings.tournamentMode ? 'text-amber-300' : 'text-slate-400'}`} />
          <span>{settings.tournamentMode ? 'TOURNAMENT' : 'TOURNEY'}</span>
        </button>
      </div>

      {/* LIVE PERFORMANCE */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-gamer italic uppercase text-xs font-bold tracking-wider text-rose-500 flex items-center gap-1.5">
            LIVE PERFORMANCE
          </h2>
          <span className="text-[10px] font-gamer font-semibold text-emerald-400 flex items-center gap-1 tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            OPTIMIZED
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {/* CPU LOAD */}
          <div className="bg-[#12121A] border border-white/5 rounded-xl p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="p-1.5 rounded-lg bg-cyan-950/40 text-cyan-400">
                <Cpu className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-2">
              <div className="font-mono text-xl font-bold text-cyan-400">{metrics.cpuLoad}%</div>
              <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">CPU LOAD</div>
            </div>
          </div>

          {/* RAM USAGE */}
          <div className="bg-[#12121A] border border-white/5 rounded-xl p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="p-1.5 rounded-lg bg-emerald-950/40 text-emerald-400">
                <HardDrive className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-2">
              <div className="font-mono text-xl font-bold text-emerald-400">{metrics.ramUsage}%</div>
              <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">RAM USAGE</div>
            </div>
          </div>

          {/* EST. FPS */}
          <div className="bg-[#12121A] border border-white/5 rounded-xl p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="p-1.5 rounded-lg bg-emerald-950/40 text-emerald-400">
                <Gauge className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-2">
              <div className="font-mono text-xl font-bold text-emerald-400">{metrics.estFps}</div>
              <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">EST. FPS</div>
            </div>
          </div>

          {/* TEMP */}
          <div className="bg-[#12121A] border border-white/5 rounded-xl p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="p-1.5 rounded-lg bg-cyan-950/40 text-cyan-400">
                <Thermometer className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-2">
              <div className="font-mono text-xl font-bold text-cyan-400">{metrics.temp}°C</div>
              <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">TEMP</div>
            </div>
          </div>
        </div>
      </div>

      {/* ANDROID SYSTEM TELEMETRY */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-gamer italic uppercase text-xs font-bold tracking-wider text-cyan-400">SYSTEM TELEMETRY</h2>
          <span className={`text-[9px] font-mono font-bold px-2 py-1 rounded border ${systemTelemetry?.source === 'android' ? 'text-emerald-400 border-emerald-500/30 bg-emerald-950/30' : 'text-amber-300 border-amber-500/30 bg-amber-950/30'}`}>
            {systemTelemetry?.source === 'android' ? 'LIVE ANDROID' : systemTelemetry?.source === 'mock' ? 'WEB PREVIEW' : 'TELEMETRY OFFLINE'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-[#12121A] border border-white/5 rounded-xl p-3">
            <div className="font-mono text-xl font-bold text-cyan-400">{systemTelemetry?.batteryTemperatureCelsius == null ? '--' : `${systemTelemetry.batteryTemperatureCelsius.toFixed(1)}°C`}</div>
            <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">BATTERY TEMP</div>
          </div>
          <div className="bg-[#12121A] border border-white/5 rounded-xl p-3">
            <div className="font-mono text-xl font-bold text-emerald-400">{systemTelemetry?.batteryLevelPercent == null ? '--' : `${Math.round(systemTelemetry.batteryLevelPercent)}%`}</div>
            <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">BATTERY LEVEL</div>
          </div>
          <div className="col-span-2 bg-[#12121A] border border-white/5 rounded-xl p-3">
            <div className="font-mono text-lg font-bold text-cyan-300">
              {systemTelemetry ? `${(systemTelemetry.availableRamBytes / 1073741824).toFixed(2)} GB / ${(systemTelemetry.totalRamBytes / 1073741824).toFixed(2)} GB` : '--'}
            </div>
            <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">AVAILABLE / TOTAL RAM</div>
          </div>
          <div className="col-span-2 bg-[#12121A] border border-white/5 rounded-xl p-3">
            <div className="font-mono text-lg font-bold text-violet-300">
              {systemTelemetry?.displayRefreshRateHz == null ? '--' : `${systemTelemetry.displayRefreshRateHz.toFixed(0)} Hz`}
            </div>
            <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">DISPLAY REFRESH RATE · NOT GAME FPS</div>
          </div>
        </div>
        <div className="text-[9px] font-mono text-slate-500 px-1">ACCESS TIER: {privilegeMode.toUpperCase()}</div>
      </div>

      {/* NETWORK STATUS */}
      <div className="space-y-2">
        <h2 className="font-gamer italic uppercase text-xs font-bold tracking-wider text-rose-500 px-1">
          NETWORK STATUS
        </h2>

        <div className="bg-[#12121A] border border-white/5 rounded-xl p-3.5 grid grid-cols-3 text-center">
          <div>
            <div className="flex items-center justify-center text-amber-400 mb-1">
              <ArrowDown className="w-4 h-4" />
            </div>
            <div className="font-mono text-lg font-bold text-amber-400">{metrics.ping}ms</div>
            <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">PING</div>
          </div>

          <div>
            <div className="flex items-center justify-center text-cyan-400 mb-1">
              <ArrowUpDown className="w-4 h-4" />
            </div>
            <div className="font-mono text-lg font-bold text-cyan-400">{metrics.jitter}ms</div>
            <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">JITTER</div>
          </div>

          <div>
            <div className="flex items-center justify-center text-emerald-400 mb-1">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div className="font-mono text-lg font-bold text-emerald-400">{metrics.packetLoss}%</div>
            <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">LOSS</div>
          </div>
        </div>
      </div>

      {/* IN-GAME PANEL PREVIEW */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-gamer italic uppercase text-xs font-bold tracking-wider text-rose-500">
            IN-GAME PANEL
          </h2>
          <button
            onClick={onOpenFloatingPanel}
            className="text-[10px] font-gamer text-cyan-400 hover:text-cyan-300 tracking-wider uppercase flex items-center gap-1"
          >
            <Sliders className="w-3 h-3" />
            Launch Floating Tool
          </button>
        </div>

        <div
          onClick={onOpenFloatingPanel}
          className="bg-[#12121A] hover:bg-[#161722] transition-colors cursor-pointer border border-white/5 rounded-xl p-3 flex items-center justify-between group"
        >
          <div className="grid grid-cols-3 gap-4 text-center flex-1 pr-3 border-r border-white/5">
            <div>
              <div className="font-mono text-sm font-bold text-emerald-400">{metrics.ping}ms</div>
              <div className="font-gamer text-[10px] text-slate-400 uppercase">PING</div>
            </div>
            <div>
              <div className="font-mono text-sm font-bold text-cyan-400">{metrics.ramUsage}%</div>
              <div className="font-gamer text-[10px] text-slate-400 uppercase">RAM</div>
            </div>
            <div>
              <div className="font-mono text-sm font-bold text-amber-400">{metrics.estFps}fps</div>
              <div className="font-gamer text-[10px] text-slate-400 uppercase">FPS</div>
            </div>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onEmergencyFix();
            }}
            title="Emergency Lag Fix"
            className="ml-3 bg-rose-600 hover:bg-rose-500 text-white font-gamer font-bold text-xs tracking-wider px-3.5 py-2 rounded-lg flex items-center gap-1 shadow-md shadow-rose-600/30 active:scale-95 transition-transform"
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
            FIX
          </button>
        </div>
      </div>
    </div>
  );
};
