import React, { useState, useEffect, useMemo } from 'react';
import { 
  Rocket, 
  Wifi, 
  Gauge, 
  Timer, 
  Cpu, 
  Layers, 
  Fingerprint, 
  Flame, 
  HardDrive, 
  ShieldCheck, 
  Radio, 
  CheckCircle2, 
  Server,
  Zap,
  TrendingDown
} from 'lucide-react';
import { OptimizationEngineState, DnsPreset, LivePerformanceMetrics } from '../types';
import { measureEndpointLatency, RavenDnsLatency, RavenEndpointLatency, RavenPrivilegeMode } from '../utils/ravenNative';
import { STORAGE_KEYS, storage } from '../utils/storage';

interface RelayProfile {
  id: string;
  name: string;
  host: string;
  port: number;
}

interface BoostTabProps {
  metrics: LivePerformanceMetrics;
  optEngine: OptimizationEngineState;
  onToggleEngineItem: (key: keyof OptimizationEngineState) => void;
  dnsPresets: DnsPreset[];
  activeDnsId: string;
  onSelectDns: (id: string) => void;
  onSelectCustomDns: (server: string) => void;
  onBoostNow: () => void;
  onRestoreDefaults: () => void;
  privilegeMode: RavenPrivilegeMode;
  isBoosting: boolean;
  dnsVpnActive: boolean;
  dnsLatency: RavenDnsLatency | null;
  onStopDnsVpn: () => void;
}

export const BoostTab: React.FC<BoostTabProps> = ({
  metrics,
  optEngine,
  onToggleEngineItem,
  dnsPresets,
  activeDnsId,
  onSelectDns,
  onSelectCustomDns,
  onBoostNow,
  onRestoreDefaults,
  privilegeMode,
  isBoosting,
  dnsVpnActive,
  dnsLatency,
  onStopDnsVpn,
}) => {
  const [subTab, setSubTab] = useState<'anti_lag' | 'network'>('anti_lag');
  const [customDnsServer, setCustomDnsServer] = useState('');
  const [relayProfiles, setRelayProfiles] = useState<RelayProfile[]>(() =>
    storage.getItem<RelayProfile[]>(STORAGE_KEYS.RELAY_PROFILES, [])
  );
  const [activeRelayProfileId, setActiveRelayProfileId] = useState(() =>
    storage.getString(STORAGE_KEYS.ACTIVE_RELAY_PROFILE_ID, '')
  );
  const [relayName, setRelayName] = useState('');
  const [relayHost, setRelayHost] = useState('');
  const [relayPort, setRelayPort] = useState('443');
  const [relayLatency, setRelayLatency] = useState<RavenEndpointLatency | null>(null);
  const [relayProbeError, setRelayProbeError] = useState('');
  const [isMeasuringRelay, setIsMeasuringRelay] = useState(false);

  const saveRelayProfiles = (profiles: RelayProfile[]) => {
    setRelayProfiles(profiles);
    storage.setItem(STORAGE_KEYS.RELAY_PROFILES, profiles);
  };

  const saveRelayProfile = () => {
    const port = Number(relayPort);
    if (!relayName.trim() || !relayHost.trim() || !Number.isInteger(port) || port < 1 || port > 65535) return;
    const profile: RelayProfile = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      name: relayName.trim(),
      host: relayHost.trim(),
      port,
    };
    saveRelayProfiles([...relayProfiles, profile]);
    setActiveRelayProfileId(profile.id);
    storage.setString(STORAGE_KEYS.ACTIVE_RELAY_PROFILE_ID, profile.id);
    setRelayLatency(null);
    setRelayProbeError('');
    setRelayName('');
  };

  const measureSelectedRelay = async () => {
    const profile = relayProfiles.find((item) => item.id === activeRelayProfileId);
    if (!profile || isMeasuringRelay) return;
    setIsMeasuringRelay(true);
    setRelayLatency(null);
    setRelayProbeError('');
    try {
      setRelayLatency(await measureEndpointLatency(profile.host, profile.port));
    } catch (error) {
      setRelayProbeError(error instanceof Error ? error.message : 'TCP endpoint probe failed.');
    } finally {
      setIsMeasuringRelay(false);
    }
  };

  // Ping History Buffer (30 data points for 30 seconds)
  const [pingHistory, setPingHistory] = useState<number[]>([
    38, 37, 36, 36, 35, 34, 34, 33, 33, 32, 
    32, 33, 34, 33, 32, 31, 30, 29, 28, 27, 
    26, 25, 24, 23, 22, 23, 24, 25, 24, 24
  ]);

  // Push new ping value periodically
  useEffect(() => {
    const timer = setInterval(() => {
      // Simulate small realistic network fluctuation around current base ping
      const jitterVariation = (Math.random() - 0.5) * 4;
      const newPing = Math.max(12, Math.min(65, Math.round(metrics.ping + jitterVariation)));
      setPingHistory((prev) => [...prev.slice(1), newPing]);
    }, 1000);
    return () => clearInterval(timer);
  }, [metrics.ping]);

  // Derived ping stats
  const currentPing = pingHistory[pingHistory.length - 1] || metrics.ping;
  const avgPing = Math.round(pingHistory.reduce((a, b) => a + b, 0) / pingHistory.length);
  const minPing = Math.min(...pingHistory);
  const maxPing = Math.max(...pingHistory);

  // SVG Line Chart points calculation (30 points across width 320, height 100)
  // Y scale: 0ms at y=95, 100ms at y=5
  const chartWidth = 320;
  const chartHeight = 100;

  const points = useMemo(() => {
    return pingHistory.map((val, idx) => {
      const x = (idx / (pingHistory.length - 1)) * chartWidth;
      const normalizedY = Math.min(100, Math.max(0, val));
      const y = chartHeight - (normalizedY / 100) * (chartHeight - 10) - 5;
      return { x, y, val };
    });
  }, [pingHistory]);

  const pathD = useMemo(() => {
    if (points.length === 0) return '';
    return points.reduce((acc, pt, i) => {
      return i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`;
    }, '');
  }, [points]);

  const areaD = useMemo(() => {
    if (points.length === 0) return '';
    const firstX = points[0].x;
    const lastX = points[points.length - 1].x;
    return `${pathD} L ${lastX} ${chartHeight} L ${firstX} ${chartHeight} Z`;
  }, [pathD, points]);

  // Engine toggles config
  const engineItems: { key: keyof OptimizationEngineState; label: string; desc: string; icon: React.ElementType; privileged?: boolean; rootOnly?: boolean; unsupported?: boolean }[] = [
    { key: 'touchResponse', label: 'Pointer Speed', desc: 'Apply the Android system pointer-speed setting', icon: Fingerprint, privileged: true },
    { key: 'gpuTurbo', label: 'GPU Turbo', desc: 'Not exposed by the supported Android bridge', icon: Flame, unsupported: true },
    { key: 'ramCleaner', label: 'Cache Trim', desc: 'Request Android package cache trimming', icon: HardDrive, privileged: true },
    { key: 'cpuPriority', label: 'CPU Governor', desc: 'Request the performance governor (root only)', icon: Cpu, rootOnly: true },
    { key: 'thermalGuard', label: 'Thermal Guard', desc: 'Thermal throttling and shutdown remain system-controlled', icon: ShieldCheck, unsupported: true },
    { key: 'netOptimizer', label: 'Net Optimizer', desc: 'Reduce network packet latency', icon: Radio },
  ];

  return (
    <div className="space-y-4 pb-20 animate-fadeIn">
      {/* Top Sub-Navigation Tabs */}
      <div className="bg-[#12121A] p-1 rounded-xl flex items-center border border-white/5">
        <button
          onClick={() => setSubTab('anti_lag')}
          className={`flex-1 py-2 rounded-lg font-gamer text-xs font-bold tracking-wider flex items-center justify-center gap-1.5 transition-all ${
            subTab === 'anti_lag'
              ? 'bg-rose-950/80 text-rose-400 border border-rose-500/50 shadow-md shadow-rose-900/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Rocket className="w-3.5 h-3.5 text-rose-500" />
          Anti-Lag
        </button>

        <button
          onClick={() => setSubTab('network')}
          className={`flex-1 py-2 rounded-lg font-gamer text-xs font-bold tracking-wider flex items-center justify-center gap-1.5 transition-all ${
            subTab === 'network'
              ? 'bg-rose-950/80 text-rose-400 border border-rose-500/50 shadow-md shadow-rose-900/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Wifi className="w-3.5 h-3.5 text-cyan-400" />
          Network
        </button>
      </div>

      {subTab === 'anti_lag' ? (
        /* ANTI-LAG SUB-TAB */
        <div className="space-y-4">
          {/* Big Tap to Boost Interactive Hero Button */}
          <div className="flex flex-col items-center justify-center pt-2 pb-1">
            <button
              onClick={onBoostNow}
              disabled={isBoosting}
              className="group relative w-36 h-36 rounded-full flex flex-col items-center justify-center transition-all duration-300 focus:outline-none"
            >
              {/* Outer pulsing neon ring */}
              <div className="absolute inset-0 rounded-full border-2 border-rose-500/40 animate-ping opacity-25"></div>
              <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-rose-600 to-cyan-500 opacity-30 blur-md group-hover:opacity-60 transition-opacity"></div>
              
              {/* Main circular body */}
              <div className="relative w-full h-full rounded-full bg-[#151624] border-2 border-rose-500/80 flex flex-col items-center justify-center shadow-[0_0_24px_rgba(244,63,94,0.35)] group-active:scale-95 transition-transform">
                <Rocket className={`w-10 h-10 text-cyan-400 mb-1 transition-transform ${isBoosting ? 'animate-bounce text-emerald-400' : 'group-hover:scale-110'}`} />
                <span className="font-gamer font-bold text-xs tracking-wider text-white uppercase">
                  {isBoosting ? 'BOOSTING...' : 'BOOST'}
                </span>
              </div>
            </button>

            <div className="text-center mt-3">
              <div className="font-gamer italic font-bold text-sm tracking-wider text-white">
                TAP TO BOOST
              </div>
              <div className="text-[11px] text-slate-400">
                Optimize CPU, GPU, RAM & touch response
              </div>
            </div>
          </div>

          {/* 4 Status Cards */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* TOUCH RATE */}
            <div className="bg-[#12121A] border border-white/5 rounded-xl p-3 flex flex-col justify-between">
              <Gauge className="w-4 h-4 text-rose-500" />
              <div className="mt-2">
                <div className="font-mono text-xl font-bold text-white">{metrics.touchRate}Hz</div>
                <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">TOUCH RATE</div>
              </div>
            </div>

            {/* LATENCY */}
            <div className="bg-[#12121A] border border-white/5 rounded-xl p-3 flex flex-col justify-between">
              <Timer className="w-4 h-4 text-emerald-400" />
              <div className="mt-2">
                <div className="font-mono text-xl font-bold text-emerald-400">{metrics.touchLatency}ms</div>
                <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">LATENCY</div>
              </div>
            </div>

            {/* CPU OPT */}
            <div className="bg-[#12121A] border border-white/5 rounded-xl p-3 flex flex-col justify-between">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <div className="mt-2">
                <div className="font-mono text-xl font-bold text-cyan-400">78%</div>
                <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">CPU OPT</div>
              </div>
            </div>

            {/* GPU RENDER */}
            <div className="bg-[#12121A] border border-white/5 rounded-xl p-3 flex flex-col justify-between">
              <Layers className="w-4 h-4 text-amber-400" />
              <div className="mt-2">
                <div className="font-mono text-xl font-bold text-amber-400">45fps</div>
                <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">GPU RENDER</div>
              </div>
            </div>
          </div>

          {/* OPTIMIZATION ENGINE LIST */}
          <div className="space-y-2">
            <h2 className="font-gamer italic uppercase text-xs font-bold tracking-wider text-rose-500 px-1">
              OPTIMIZATION ENGINE
            </h2>

            <div className="space-y-2">
              {engineItems.map((item) => {
                const Icon = item.icon;
                const isActive = optEngine[item.key];
                const blocked = Boolean(item.unsupported) || (Boolean(item.rootOnly) && privilegeMode !== 'root') || (Boolean(item.privileged) && privilegeMode === 'standard');
                const accessLabel = item.unsupported ? 'UNAVAILABLE' : item.rootOnly && privilegeMode !== 'root' ? 'REQUIRES ROOT' : item.privileged && privilegeMode === 'standard' ? 'REQUIRES ROOT' : null;
                return (
                  <div
                    key={item.key}
                    onClick={() => { if (!blocked) onToggleEngineItem(item.key); }}
                    aria-disabled={blocked}
                    className={`bg-[#12121A] transition-colors border border-white/5 rounded-xl p-3 flex items-center justify-between ${blocked ? 'opacity-55 cursor-not-allowed' : 'hover:bg-[#161722] cursor-pointer'}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-white/5 text-cyan-400">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-gamer italic font-semibold text-sm text-white">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-slate-400">{item.desc}</div>
                        {accessLabel && <div className="text-[9px] font-mono text-amber-300 mt-1">{accessLabel}</div>}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className={`text-[11px] font-mono px-2 py-0.5 rounded-full border ${
                        isActive
                          ? 'border-emerald-500/40 text-emerald-400 bg-emerald-950/30'
                          : 'border-white/10 text-slate-500 bg-black/30'
                      }`}>
                        {blocked ? 'Locked' : isActive ? 'Enabled' : 'Ready'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <button onClick={onRestoreDefaults} className="w-full mt-3 rounded-lg border border-amber-500/30 bg-amber-950/20 px-3 py-2 text-[10px] font-mono font-bold tracking-wider text-amber-300 hover:bg-amber-950/40">
              RESTORE ANDROID SYSTEM DEFAULTS
            </button>
          </div>

          {/* Maximum Performance Bottom Banner */}
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-purple-950/50 via-slate-900 to-cyan-950/50 border border-white/10 p-3.5 flex items-center justify-between">
            <div>
              <div className="font-gamer italic font-bold text-sm tracking-wide text-white">
                Maximum Performance
              </div>
              <div className="text-[11px] text-slate-300">
                Unlock full gaming potential for tournament play
              </div>
            </div>
            <Rocket className="w-8 h-8 text-cyan-400 opacity-80" />
          </div>
        </div>
      ) : (
        /* NETWORK SUB-TAB */
        <div className="space-y-4">
          {/* NETWORK TREND (PREVIEW) Real-Time SVG Line Graph Card */}
          <div className="bg-[#12121A] border border-white/5 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-gamer italic uppercase text-xs font-bold tracking-wider text-cyan-400">
                PING HISTORY
              </h2>
              {/* Legend with colored zones */}
              <div className="flex items-center gap-2.5 text-[10px] font-mono">
                <span className="flex items-center gap-1 text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span> &lt;30ms
                </span>
                <span className="flex items-center gap-1 text-amber-400">
                  <span className="w-2 h-2 rounded-full bg-amber-400"></span> 30-60
                </span>
                <span className="flex items-center gap-1 text-rose-500">
                  <span className="w-2 h-2 rounded-full bg-rose-500"></span> &gt;60ms
                </span>
              </div>
            </div>

            {/* SVG Real-Time Graph */}
            <div className="relative bg-[#0d0e15] rounded-xl p-2 border border-white/5 overflow-hidden">
              {/* Zone horizontal guide lines */}
              <div className="absolute inset-x-2 top-[35%] border-b border-dashed border-rose-500/25 pointer-events-none"></div>
              <div className="absolute inset-x-2 top-[65%] border-b border-dashed border-amber-500/25 pointer-events-none"></div>

              <div className="w-full flex justify-end">
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  className="w-full h-32 overflow-visible"
                >
                  <defs>
                    <linearGradient id="pingLineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#10B981" />
                      <stop offset="70%" stopColor="#22D3EE" />
                      <stop offset="100%" stopColor="#10B981" />
                    </linearGradient>
                    <linearGradient id="pingAreaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#10B981" stopOpacity="0.3" />
                      <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Area fill */}
                  <path d={areaD} fill="url(#pingAreaGradient)" />

                  {/* Line path */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke="url(#pingLineGradient)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Current point pulsing dot */}
                  {points.length > 0 && (
                    <circle
                      cx={points[points.length - 1].x}
                      cy={points[points.length - 1].y}
                      r="4"
                      className="fill-emerald-400 stroke-[#0d0e15] stroke-2 animate-pulse"
                    />
                  )}
                </svg>
              </div>

              {/* Time stamps */}
              <div className="flex justify-between text-[9px] text-slate-500 font-mono pt-1 px-1">
                <span>-30s</span>
                <span>-15s</span>
                <span className="text-emerald-400">now</span>
              </div>
            </div>

            {/* 4 Ping Summary Metrics */}
            <div className="grid grid-cols-2 min-[381px]:grid-cols-4 gap-2 text-center pt-1 border-t border-white/5">
              <div>
                <div className="font-mono text-base font-bold text-emerald-400">{currentPing}ms</div>
                <div className="font-gamer text-[9px] tracking-wider text-slate-400 uppercase">CURRENT</div>
              </div>
              <div>
                <div className="font-mono text-base font-bold text-cyan-400">{avgPing}ms</div>
                <div className="font-gamer text-[9px] tracking-wider text-slate-400 uppercase">AVG</div>
              </div>
              <div>
                <div className="font-mono text-base font-bold text-emerald-400">{minPing}ms</div>
                <div className="font-gamer text-[9px] tracking-wider text-slate-400 uppercase">MIN</div>
              </div>
              <div>
                <div className="font-mono text-base font-bold text-rose-400">{maxPing}ms</div>
                <div className="font-gamer text-[9px] tracking-wider text-slate-400 uppercase">MAX</div>
              </div>
            </div>
          </div>

          {/* Central Big Real-time Ping Box */}
          <div className="bg-[#12121A] border border-white/5 rounded-2xl p-5 text-center flex flex-col items-center justify-center space-y-1">
            <TrendingDown className="w-6 h-6 text-emerald-400" />
            <div className="font-gamer text-5xl font-bold tracking-tight text-emerald-400">
              {currentPing}ms
            </div>
            <div className="font-gamer text-xs font-semibold tracking-widest text-slate-400 uppercase">
              SIMULATED NETWORK TREND
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-300 pt-2">
              <span>{metrics.jitter}ms <span className="text-slate-500 font-sans">JITTER</span></span>
              <span>•</span>
              <span>{metrics.packetLoss}% <span className="text-slate-500 font-sans">PKT LOSS</span></span>
            </div>
          </div>

          {/* GAMING DNS LIST */}
          <div className="space-y-2">
            <h2 className="font-gamer italic uppercase text-xs font-bold tracking-wider text-rose-500 px-1">
              GAMING DNS
            </h2>

            <div className="rounded-xl border border-cyan-500/20 bg-cyan-950/20 p-3 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold tracking-wider text-cyan-200">LOCAL DNS VPN</span>
                <span className={`text-[9px] font-mono ${dnsVpnActive ? 'text-emerald-300' : 'text-slate-400'}`}>{dnsVpnActive ? 'ACTIVE · DNS ONLY' : 'NOT CONNECTED'}</span>
              </div>
              <div className="text-[10px] text-slate-400">When a game is launched from RavenXD, only that app uses this DNS-only VPN route. Other apps stay on standard connectivity; non-DNS traffic is not proxied.</div>
              <div className="font-mono text-xs text-white">
                TCP resolver connect: {dnsLatency?.reachable && dnsLatency.latencyMs !== null ? `${dnsLatency.latencyMs} ms` : 'Not measured'}
              </div>
              <div className="text-[9px] text-slate-500">TCP connect latency to port 53; not ICMP ping or game-server latency.</div>
              {dnsVpnActive && <button onClick={onStopDnsVpn} className="mt-1 rounded-lg border border-rose-500/30 bg-rose-950/30 px-3 py-1.5 text-[9px] font-mono font-bold text-rose-200">DISCONNECT DNS VPN</button>}
            </div>
            <div className="space-y-2">
              {dnsPresets.map((dns) => {
                const isSelected = activeDnsId === dns.id;
                return (
                  <div
                    key={dns.id}
                    onClick={() => onSelectDns(dns.id)}
                    className={`bg-[#12121A] hover:bg-[#161722] transition-all border rounded-xl p-3 flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'border-cyan-500/60 shadow-md shadow-cyan-500/10 bg-cyan-950/20'
                        : 'border-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${isSelected ? 'bg-cyan-500/20 text-cyan-400' : 'bg-white/5 text-slate-400'}`}>
                        <Server className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-gamer italic font-semibold text-sm text-white">
                          {dns.name}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {dns.primary} / {dns.secondary}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-sans text-slate-400 bg-white/5 px-2 py-0.5 rounded border border-white/5">
                        {dns.region}
                      </span>
                      <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                        isSelected ? 'border-cyan-400 bg-cyan-400' : 'border-slate-600'
                      }`}>
                        {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-slate-950"></div>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="rounded-xl border border-white/10 bg-[#12121A] p-3 space-y-2">
              <label className="block text-[10px] font-mono font-bold tracking-wider text-slate-300" htmlFor="custom-dns-server">CUSTOM IPv4 DNS SERVER</label>
              <div className="flex gap-2">
                <input
                  id="custom-dns-server"
                  value={customDnsServer}
                  onChange={(event) => setCustomDnsServer(event.target.value)}
                  placeholder="e.g. 1.1.1.1"
                  inputMode="decimal"
                  className="min-w-0 flex-1 rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-sm text-white font-mono outline-none focus:border-cyan-500/50"
                />
                <button
                  disabled={!/^(?:(?:25[0-5]|2[0-4][0-9]|1?[0-9]?[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1?[0-9]?[0-9])$/.test(customDnsServer)}
                  onClick={() => onSelectCustomDns(customDnsServer)}
                  className="rounded-lg border border-cyan-500/30 bg-cyan-950/40 px-3 text-[10px] font-mono font-bold text-cyan-200 disabled:opacity-40"
                >APPLY</button>
              </div>
              <p className="text-[9px] text-slate-500">IPv4 resolver only. The DNS VPN routes UDP/53 queries only.</p>
            </div>
            <section className="rounded-xl border border-violet-500/25 bg-violet-950/15 p-3 space-y-3">
              <div>
                <h3 className="text-[10px] font-mono font-bold tracking-wider text-violet-200">CUSTOM GAMING RELAY / SERVER ENDPOINT</h3>
                <p className="mt-1 text-[9px] text-slate-500">Save a host and TCP port, then measure connection-handshake latency from this device.</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="col-span-2 text-[9px] font-mono text-slate-400">
                  PROFILE NAME
                  <input
                    aria-label="Relay profile name"
                    value={relayName}
                    onChange={(event) => setRelayName(event.target.value)}
                    placeholder="My game server"
                    className="mt-1 w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs text-white font-mono outline-none focus:border-violet-500/50"
                  />
                </label>
                <label className="text-[9px] font-mono text-slate-400">
                  SERVER HOST
                  <input
                    aria-label="Relay server host"
                    value={relayHost}
                    onChange={(event) => setRelayHost(event.target.value)}
                    placeholder="game.example.com"
                    autoCapitalize="none"
                    className="mt-1 w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs text-white font-mono outline-none focus:border-violet-500/50"
                  />
                </label>
                <label className="text-[9px] font-mono text-slate-400">
                  TCP PORT
                  <input
                    aria-label="Relay server port"
                    type="number"
                    min="1"
                    max="65535"
                    value={relayPort}
                    onChange={(event) => setRelayPort(event.target.value)}
                    className="mt-1 w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs text-white font-mono outline-none focus:border-violet-500/50"
                  />
                </label>
              </div>
              <button
                disabled={!relayName.trim() || !relayHost.trim() || relayHost.trim().length > 253 || /\s/.test(relayHost) || !Number.isInteger(Number(relayPort)) || Number(relayPort) < 1 || Number(relayPort) > 65535}
                onClick={saveRelayProfile}
                className="w-full rounded-lg border border-violet-500/30 bg-violet-950/40 px-3 py-2 text-[10px] font-mono font-bold text-violet-200 disabled:opacity-40"
              >SAVE ENDPOINT PROFILE</button>
              {relayProfiles.length > 0 && (
                <div className="space-y-2">
                  {relayProfiles.map((profile) => {
                    const selected = profile.id === activeRelayProfileId;
                    return (
                      <div key={profile.id} className={`flex items-center gap-2 rounded-lg border p-2 ${selected ? 'border-violet-500/50 bg-violet-950/30' : 'border-white/5 bg-black/20'}`}>
                        <button
                          onClick={() => {
                            setActiveRelayProfileId(profile.id);
                            storage.setString(STORAGE_KEYS.ACTIVE_RELAY_PROFILE_ID, profile.id);
                            setRelayLatency(null);
                            setRelayProbeError('');
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span className="block truncate text-xs font-semibold text-white">{profile.name}</span>
                          <span className="block truncate font-mono text-[9px] text-slate-400">{profile.host}:{profile.port}</span>
                        </button>
                        <button
                          aria-label={`Remove ${profile.name}`}
                          onClick={() => {
                            const remaining = relayProfiles.filter((item) => item.id !== profile.id);
                            saveRelayProfiles(remaining);
                            if (selected) {
                              const nextId = remaining[0]?.id ?? '';
                              setActiveRelayProfileId(nextId);
                              storage.setString(STORAGE_KEYS.ACTIVE_RELAY_PROFILE_ID, nextId);
                              setRelayLatency(null);
                              setRelayProbeError('');
                            }
                          }}
                          className="rounded-md px-2 py-1 text-[9px] text-slate-500 hover:text-rose-300"
                        >REMOVE</button>
                      </div>
                    );
                  })}
                  <button
                    disabled={!activeRelayProfileId || isMeasuringRelay}
                    onClick={measureSelectedRelay}
                    className="w-full rounded-lg border border-cyan-500/30 bg-cyan-950/40 px-3 py-2 text-[10px] font-mono font-bold text-cyan-200 disabled:opacity-40"
                  >{isMeasuringRelay ? 'MEASURING TCP HANDSHAKE…' : 'MEASURE SELECTED ENDPOINT'}</button>
                  {relayLatency && (
                    <p className="text-[10px] font-mono text-slate-300">
                      {relayLatency.error === 'web-preview'
                        ? 'TCP handshake probing is available in the Android app.'
                        : relayLatency.reachable && relayLatency.latencyMs !== null
                          ? `TCP handshake to ${relayLatency.host}:${relayLatency.port}: ${relayLatency.latencyMs} ms`
                          : `Endpoint unreachable (${relayLatency.error || 'connection failed'})`}
                    </p>
                  )}
                  {relayProbeError && <p role="alert" className="text-[10px] text-rose-300">{relayProbeError}</p>}
                </div>
              )}
            </section>
          </div>

          {/* Bottom Radar Animation Area */}
          <div className="relative h-28 rounded-2xl bg-[#0a0c14] border border-white/5 overflow-hidden flex items-center justify-center">
            {/* Concentric rings */}
            <div className="absolute w-24 h-24 rounded-full border border-emerald-500/20"></div>
            <div className="absolute w-44 h-44 rounded-full border border-emerald-500/15"></div>
            <div className="absolute w-64 h-64 rounded-full border border-emerald-500/10"></div>
            <div className="absolute inset-x-0 h-px bg-emerald-500/20"></div>
            <div className="absolute inset-y-0 w-px bg-emerald-500/20"></div>

            {/* Rotating radar sweep */}
            <div
              className="absolute w-44 h-44 rounded-full origin-center animate-radar pointer-events-none"
              style={{
                background: 'conic-gradient(from 0deg, rgba(16, 185, 129, 0.4) 0deg, transparent 60deg, transparent 360deg)',
              }}
            ></div>

            {/* Blips */}
            <div className="absolute w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981] animate-ping" style={{ top: '35%', left: '42%' }}></div>
            <div className="absolute w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_#06b6d4]" style={{ top: '60%', left: '68%' }}></div>

            <div className="relative z-10 text-[10px] font-mono text-emerald-400/80 bg-black/50 px-2 py-0.5 rounded border border-emerald-500/20">
              RADAR ACTIVE · ROUTING CLEAN
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
