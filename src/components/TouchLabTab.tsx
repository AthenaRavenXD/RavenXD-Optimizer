import React, { useState, useRef, useEffect } from 'react';
import { 
  Sliders, 
  FlaskConical, 
  MousePointer2, 
  Fingerprint, 
  Target, 
  Move, 
  Compass, 
  Minus, 
  Plus, 
  RotateCcw, 
  Save, 
  Crosshair, 
  Hand,
  Sparkles,
  Trophy
} from 'lucide-react';
import { SensitivityPreset, TestResult } from '../types';
import { PRESET_CONFIGS } from '../utils/optimizer';

interface TouchLabTabProps {
  pointerSpeed: number;
  touchSensitivity: number;
  aimAcceleration: number;
  dragSmoothing: number;
  gyroSensitivity: number;
  onChangePointerSpeed: (val: number) => void;
  onChangeTouchSensitivity: (val: number) => void;
  onChangeAimAcceleration: (val: number) => void;
  onChangeDragSmoothing: (val: number) => void;
  onChangeGyroSensitivity: (val: number) => void;
  onApplyPreset: (preset: SensitivityPreset) => void;
  onSaveTestResult: (result: TestResult) => void;
  isPro?: boolean;
  onRequirePro?: () => void;
}

export const TouchLabTab: React.FC<TouchLabTabProps> = ({
  pointerSpeed,
  touchSensitivity,
  aimAcceleration,
  dragSmoothing,
  gyroSensitivity,
  onChangePointerSpeed,
  onChangeTouchSensitivity,
  onChangeAimAcceleration,
  onChangeDragSmoothing,
  onChangeGyroSensitivity,
  onApplyPreset,
  onSaveTestResult,
  isPro = false,
  onRequirePro,
}) => {
  const [subTab, setSubTab] = useState<'controls' | 'arena'>('controls');

  // Test Arena State
  const [touchCount, setTouchCount] = useState(0);
  const [maxTouches, setMaxTouches] = useState(0);
  const [tapCount, setTapCount] = useState(0);
  const [testActive, setTestActive] = useState(false);
  const [testTimeRemaining, setTestTimeRemaining] = useState(5);
  const [testCompleted, setTestCompleted] = useState(false);
  const [recentLatency, setRecentLatency] = useState(12);
  const [swipeSpeed, setSwipeSpeed] = useState(0);
  
  // Active touch points on screen for multi-touch visualization
  const [activePoints, setActivePoints] = useState<{ id: number; x: number; y: number }[]>([]);
  const lastTouchTimeRef = useRef<number>(Date.now());
  const arenaRef = useRef<HTMLDivElement>(null);

  // Aim target drill state
  const [aimDrillActive, setAimDrillActive] = useState(false);
  const [drillTarget, setDrillTarget] = useState<{ x: number; y: number; id: number } | null>(null);
  const [drillHits, setDrillHits] = useState(0);
  const [drillReactionTimes, setDrillReactionTimes] = useState<number[]>([]);
  const drillSpawnTimeRef = useRef<number>(0);

  // Tap test timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (testActive && testTimeRemaining > 0) {
      interval = setInterval(() => {
        setTestTimeRemaining((prev) => {
          if (prev <= 1) {
            setTestActive(false);
            setTestCompleted(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [testActive, testTimeRemaining]);

  // Spawn new aim target
  const spawnAimTarget = () => {
    if (!arenaRef.current) return;
    const rect = arenaRef.current.getBoundingClientRect();
    const padding = 40;
    const x = padding + Math.random() * (rect.width - padding * 2);
    const y = padding + Math.random() * (rect.height - padding * 2);
    setDrillTarget({ x, y, id: Date.now() });
    drillSpawnTimeRef.current = performance.now();
  };

  const startTapTest = () => {
    setTapCount(0);
    setTouchCount(0);
    setMaxTouches(0);
    setTestTimeRemaining(5);
    setTestCompleted(false);
    setAimDrillActive(false);
    setTestActive(true);
  };

  const startAimDrill = () => {
    setAimDrillActive(true);
    setTestActive(false);
    setDrillHits(0);
    setDrillReactionTimes([]);
    spawnAimTarget();
  };

  const handleTargetHit = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    const reaction = Math.round(performance.now() - drillSpawnTimeRef.current);
    setDrillReactionTimes((prev) => [...prev, reaction]);
    setDrillHits((prev) => prev + 1);

    if (drillHits >= 7) {
      // Finished drill
      setAimDrillActive(false);
      setDrillTarget(null);
      const avgReaction = Math.round(
        [...drillReactionTimes, reaction].reduce((a, b) => a + b, 0) / (drillHits + 1)
      );
      const result: TestResult = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        type: 'aim_accuracy',
        score: avgReaction,
        touchesDetected: drillHits + 1,
        avgLatencyMs: avgReaction,
        rating: avgReaction < 210 ? 'ESPORTS PRO' : avgReaction < 280 ? 'HIGH COMPETITIVE' : 'BALANCED',
      };
      onSaveTestResult(result);
    } else {
      spawnAimTarget();
    }
  };

  // Pointer event handlers for touch arena
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const now = Date.now();
    const delta = now - lastTouchTimeRef.current;
    lastTouchTimeRef.current = now;
    if (delta > 10 && delta < 500) {
      setRecentLatency(Math.min(45, Math.max(8, Math.round(delta * 0.15))));
    }

    if (arenaRef.current) {
      const rect = arenaRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setActivePoints((prev) => [...prev.filter((p) => p.id !== e.pointerId), { id: e.pointerId, x, y }]);
    }

    setTouchCount((prev) => {
      const next = prev + 1;
      setMaxTouches((m) => Math.max(m, next));
      return next;
    });

    if (testActive) {
      setTapCount((prev) => prev + 1);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (arenaRef.current && e.buttons > 0) {
      const rect = arenaRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setActivePoints((prev) =>
        prev.map((p) => (p.id === e.pointerId ? { id: p.id, x, y } : p))
      );
      const velocity = Math.hypot(e.movementX, e.movementY) * 60;
      setSwipeSpeed(Math.round(velocity));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setActivePoints((prev) => prev.filter((p) => p.id !== e.pointerId));
    setTouchCount((prev) => Math.max(0, prev - 1));
  };

  const handleSaveAndReset = () => {
    if (tapCount > 0 || testCompleted) {
      const tapsPerSec = Number((tapCount / 5).toFixed(1));
      const result: TestResult = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        type: 'tap_speed',
        score: tapsPerSec,
        touchesDetected: maxTouches || 1,
        avgLatencyMs: recentLatency,
        rating: tapsPerSec >= 8 ? 'ESPORTS PRO' : tapsPerSec >= 5 ? 'COMPETITIVE' : 'NORMAL',
      };
      onSaveTestResult(result);
    }
    setTapCount(0);
    setTouchCount(0);
    setMaxTouches(0);
    setTestActive(false);
    setTestCompleted(false);
    setAimDrillActive(false);
    setDrillTarget(null);
  };

  const presets: { id: SensitivityPreset; pct: string; title: string; desc: string }[] = [
    { id: 'LOW', pct: '20%', title: 'LOW', desc: 'Precision sniping' },
    { id: 'NORMAL', pct: '45%', title: 'NORMAL', desc: 'Balanced aim' },
    { id: 'HIGH', pct: '70%', title: 'HIGH', desc: 'Fast response' },
    { id: 'ULTRA', pct: '90%', title: 'ULTRA', desc: 'Extreme speed' },
    { id: 'ESPORTS', pct: '100%', title: 'ESPORTS', desc: 'Tournament grade' },
  ];

  return (
    <div className="space-y-4 pb-20 animate-fadeIn">
      {/* Top Sub-Navigation Pill */}
      <div className="bg-[#12121A] p-1 rounded-xl flex items-center border border-white/5">
        <button
          onClick={() => setSubTab('controls')}
          className={`flex-1 py-2 rounded-lg font-gamer text-xs font-bold tracking-wider flex items-center justify-center gap-1.5 transition-all ${
            subTab === 'controls'
              ? 'bg-rose-950/80 text-rose-400 border border-rose-500/50 shadow-md shadow-rose-900/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          Controls
        </button>

        <button
          onClick={() => setSubTab('arena')}
          className={`flex-1 py-2 rounded-lg font-gamer text-xs font-bold tracking-wider flex items-center justify-center gap-1.5 transition-all ${
            subTab === 'arena'
              ? 'bg-rose-950/80 text-rose-400 border border-rose-500/50 shadow-md shadow-rose-900/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <FlaskConical className="w-3.5 h-3.5 text-rose-400" />
          Test Arena
        </button>
      </div>

      {subTab === 'controls' ? (
        /* CONTROLS SUB-TAB */
        <div className="space-y-4">
          {/* SENSITIVITY PRESETS */}
          <div className="space-y-2">
            <h2 className="font-gamer italic uppercase text-xs font-bold tracking-wider text-rose-500 px-1">
              SENSITIVITY PRESETS
            </h2>

            <div className="grid grid-cols-5 gap-1.5">
              {presets.map((p) => {
                const isSelected =
                  touchSensitivity === PRESET_CONFIGS[p.id].touchSensitivity;
                const proLocked = (p.id === 'ULTRA' || p.id === 'ESPORTS') && !isPro;
                return (
                  <button
                    key={p.id}
                    onClick={() => proLocked ? onRequirePro?.() : onApplyPreset(p.id)}
                    aria-label={proLocked ? `${p.title} Pro preset, locked` : `${p.title} preset`}
                    className={`relative bg-[#12121A] p-2 rounded-xl text-center border transition-all flex flex-col justify-between h-20 ${
                      isSelected
                        ? 'border-rose-500 shadow-md shadow-rose-500/20 bg-rose-950/20 ring-1 ring-rose-500/30'
                        : 'border-white/5 hover:border-white/20'
                    }`}
                  >
                    {proLocked && <span className="absolute right-1 top-1 rounded bg-amber-500/15 px-1 text-[7px] font-bold text-amber-300">PRO</span>}
                    <span className="font-mono text-sm font-bold text-white">{p.pct}</span>
                    <span className="font-gamer text-xs font-bold tracking-wider text-rose-400 uppercase">
                      {p.title}
                    </span>
                    <span className="text-[8px] text-slate-400 line-clamp-1 leading-tight">{p.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TOUCH CONTROLS SLIDERS */}
          <div className="space-y-2">
            <h2 className="font-gamer italic uppercase text-xs font-bold tracking-wider text-rose-500 px-1">
              TOUCH CONTROLS
            </h2>

            <div className="space-y-2.5">
              {/* 1. Pointer Speed */}
              <div className="bg-[#12121A] border border-white/5 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded-lg bg-rose-950/40 text-rose-400">
                      <MousePointer2 className="w-4 h-4" />
                    </span>
                    <span className="font-gamer italic text-sm font-semibold tracking-wider text-white">
                      Pointer Speed
                    </span>
                  </div>
                  <span className="font-mono text-sm font-bold text-rose-500">{pointerSpeed}%</span>
                </div>

                <div className="relative w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-rose-500 transition-all duration-150"
                    style={{ width: `${pointerSpeed}%` }}
                  ></div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => onChangePointerSpeed(Math.max(0, pointerSpeed - 5))}
                    className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex items-center gap-1.5">
                    {[20, 40, 60, 80, 100].map((step) => (
                      <span
                        key={step}
                        className={`w-1.5 h-1.5 rounded-full transition-colors ${
                          pointerSpeed >= step ? 'bg-rose-500' : 'bg-slate-800'
                        }`}
                      ></span>
                    ))}
                  </div>
                  <button
                    onClick={() => onChangePointerSpeed(Math.min(100, pointerSpeed + 5))}
                    className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 2. Touch Sensitivity */}
              <div className="bg-[#12121A] border border-white/5 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded-lg bg-cyan-950/40 text-cyan-400">
                      <Fingerprint className="w-4 h-4" />
                    </span>
                    <span className="font-gamer italic text-sm font-semibold tracking-wider text-white">
                      Touch Sensitivity
                    </span>
                  </div>
                  <span className="font-mono text-sm font-bold text-cyan-400">{touchSensitivity}%</span>
                </div>

                <div className="relative w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-cyan-400 transition-all duration-150"
                    style={{ width: `${touchSensitivity}%` }}
                  ></div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => onChangeTouchSensitivity(Math.max(0, touchSensitivity - 5))}
                    className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex items-center gap-1.5">
                    {[20, 40, 60, 80, 100].map((step) => (
                      <span
                        key={step}
                        className={`w-1.5 h-1.5 rounded-full transition-colors ${
                          touchSensitivity >= step ? 'bg-cyan-400' : 'bg-slate-800'
                        }`}
                      ></span>
                    ))}
                  </div>
                  <button
                    onClick={() => onChangeTouchSensitivity(Math.min(100, touchSensitivity + 5))}
                    className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 3. Aim Acceleration */}
              <div className="bg-[#12121A] border border-white/5 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded-lg bg-amber-950/40 text-amber-400">
                      <Target className="w-4 h-4" />
                    </span>
                    <span className="font-gamer italic text-sm font-semibold tracking-wider text-white">
                      Aim Acceleration
                    </span>
                  </div>
                  <span className="font-mono text-sm font-bold text-amber-400">{aimAcceleration}%</span>
                </div>

                <div className="relative w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-150"
                    style={{ width: `${aimAcceleration}%` }}
                  ></div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => onChangeAimAcceleration(Math.max(0, aimAcceleration - 5))}
                    className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex items-center gap-1.5">
                    {[20, 40, 60, 80, 100].map((step) => (
                      <span
                        key={step}
                        className={`w-1.5 h-1.5 rounded-full transition-colors ${
                          aimAcceleration >= step ? 'bg-amber-400' : 'bg-slate-800'
                        }`}
                      ></span>
                    ))}
                  </div>
                  <button
                    onClick={() => onChangeAimAcceleration(Math.min(100, aimAcceleration + 5))}
                    className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 4. Drag Smoothing */}
              <div className="bg-[#12121A] border border-white/5 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded-lg bg-emerald-950/40 text-emerald-400">
                      <Move className="w-4 h-4" />
                    </span>
                    <span className="font-gamer italic text-sm font-semibold tracking-wider text-white">
                      Drag Smoothing
                    </span>
                  </div>
                  <span className="font-mono text-sm font-bold text-emerald-400">{dragSmoothing}%</span>
                </div>

                <div className="relative w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-150"
                    style={{ width: `${dragSmoothing}%` }}
                  ></div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => onChangeDragSmoothing(Math.max(0, dragSmoothing - 5))}
                    className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex items-center gap-1.5">
                    {[20, 40, 60, 80, 100].map((step) => (
                      <span
                        key={step}
                        className={`w-1.5 h-1.5 rounded-full transition-colors ${
                          dragSmoothing >= step ? 'bg-emerald-400' : 'bg-slate-800'
                        }`}
                      ></span>
                    ))}
                  </div>
                  <button
                    onClick={() => onChangeDragSmoothing(Math.min(100, dragSmoothing + 5))}
                    className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 5. Gyro Sensitivity */}
              <div className="bg-[#12121A] border border-white/5 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded-lg bg-orange-950/40 text-orange-400">
                      <Compass className="w-4 h-4" />
                    </span>
                    <span className="font-gamer italic text-sm font-semibold tracking-wider text-white">
                      Gyro Sensitivity
                    </span>
                  </div>
                  <span className="font-mono text-sm font-bold text-orange-400">{gyroSensitivity}%</span>
                </div>

                <div className="relative w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-orange-400 transition-all duration-150"
                    style={{ width: `${gyroSensitivity}%` }}
                  ></div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => onChangeGyroSensitivity(Math.max(0, gyroSensitivity - 5))}
                    className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex items-center gap-1.5">
                    {[20, 40, 60, 80, 100].map((step) => (
                      <span
                        key={step}
                        className={`w-1.5 h-1.5 rounded-full transition-colors ${
                          gyroSensitivity >= step ? 'bg-orange-400' : 'bg-slate-800'
                        }`}
                      ></span>
                    ))}
                  </div>
                  <button
                    onClick={() => onChangeGyroSensitivity(Math.min(100, gyroSensitivity + 5))}
                    className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* TEST ARENA SUB-TAB */
        <div className="space-y-4">
          {/* Top Real-time Metrics bar */}
          <div className="bg-[#12121A] border border-white/5 rounded-xl p-3 grid grid-cols-4 text-center">
            <div>
              <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">TOUCHES</div>
              <div className="font-mono text-xl font-bold text-rose-500">{touchCount}</div>
            </div>
            <div>
              <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">MAX</div>
              <div className="font-mono text-xl font-bold text-amber-400">{maxTouches}</div>
            </div>
            <div>
              <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">TAPS</div>
              <div className="font-mono text-xl font-bold text-emerald-400">{tapCount}</div>
            </div>
            <div>
              <div className="font-gamer text-[10px] tracking-wider text-slate-400 uppercase">LATENCY</div>
              <div className="font-mono text-xl font-bold text-cyan-400">{recentLatency}ms</div>
            </div>
          </div>

          {/* Interactive Touch Test Grid Area */}
          <div
            ref={arenaRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="relative h-96 w-full rounded-2xl bg-[#0d0e15] border border-white/10 overflow-hidden cursor-crosshair touch-none select-none flex flex-col justify-between p-4"
          >
            {/* Background 3x4 Tactical Calibration Grid */}
            <div className="absolute inset-0 grid grid-cols-3 grid-rows-4 pointer-events-none divide-x divide-y divide-white/5">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="hover:bg-cyan-500/5 transition-colors"></div>
              ))}
            </div>

            {/* Active touch rings */}
            {activePoints.map((pt) => (
              <div
                key={pt.id}
                style={{ left: pt.x, top: pt.y }}
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              >
                <div className="w-12 h-12 rounded-full border-2 border-cyan-400 bg-cyan-400/20 animate-ping"></div>
                <div className="absolute inset-0 w-8 h-8 -translate-x-1/2 -translate-y-1/2 left-1/2 top-1/2 rounded-full border border-rose-500 bg-rose-500/30"></div>
                <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[9px] font-mono text-cyan-300 whitespace-nowrap bg-black/60 px-1 rounded">
                  Touch #{pt.id}
                </span>
              </div>
            ))}

            {/* Aim target if aim drill is active */}
            {aimDrillActive && drillTarget && (
              <div
                onClick={handleTargetHit}
                onTouchStart={handleTargetHit}
                style={{ left: drillTarget.x, top: drillTarget.y }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-rose-600/30 border-2 border-rose-500 flex items-center justify-center cursor-pointer shadow-[0_0_16px_#f43f5e] animate-pulse z-20"
              >
                <Crosshair className="w-7 h-7 text-white" />
                <span className="absolute text-[9px] font-bold text-amber-300 -top-4 font-mono">
                  TARGET #{drillHits + 1}/8
                </span>
              </div>
            )}

            {/* Test info overlay */}
            <div className="relative z-10 text-center pointer-events-none mt-auto mb-auto">
              {testActive ? (
                <div className="space-y-2">
                  <div className="font-gamer text-4xl font-bold text-rose-500 animate-pulse">
                    {testTimeRemaining}s REMAINING
                  </div>
                  <div className="text-xs text-slate-300 font-sans">
                    Tap anywhere on the grid as fast as you can!
                  </div>
                  <div className="font-mono text-2xl font-bold text-white">
                    {tapCount} TAPS ({(tapCount / (6 - testTimeRemaining || 1)).toFixed(1)}/s)
                  </div>
                </div>
              ) : testCompleted ? (
                <div className="space-y-2 bg-[#12121A]/90 p-4 rounded-xl border border-rose-500/30 max-w-xs mx-auto shadow-xl">
                  <Trophy className="w-8 h-8 text-amber-400 mx-auto" />
                  <div className="font-gamer text-xl font-bold text-white">TEST COMPLETED</div>
                  <div className="font-mono text-sm text-emerald-400 font-bold">
                    {(tapCount / 5).toFixed(1)} taps/second
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Response rating: {tapCount >= 35 ? 'ESPORTS PRO 🏆' : 'COMPETITIVE ⚡'}
                  </div>
                </div>
              ) : aimDrillActive ? (
                <div className="text-xs text-slate-300 font-sans">
                  Tap the glowing target as soon as it appears!
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
                    <Hand className="w-5 h-5" />
                  </div>
                  <div className="font-gamer italic text-sm text-slate-300 tracking-wider">
                    Touch to test multi-touch & gestures
                  </div>
                  {swipeSpeed > 0 && (
                    <div className="text-[11px] font-mono text-cyan-400">
                      Swipe Velocity: {swipeSpeed} px/s
                    </div>
                  )}
                  <div className="flex items-center justify-center gap-2 pointer-events-auto pt-2">
                    <button
                      onClick={startTapTest}
                      className="bg-rose-950/70 hover:bg-rose-900 border border-rose-500/50 text-rose-300 font-gamer font-bold text-xs tracking-wider px-4 py-2 rounded-lg transition-colors shadow-md shadow-rose-950/50"
                    >
                      START TAP TEST
                    </button>
                    <button
                      onClick={startAimDrill}
                      className="bg-cyan-950/70 hover:bg-cyan-900 border border-cyan-500/50 text-cyan-300 font-gamer font-bold text-xs tracking-wider px-4 py-2 rounded-lg transition-colors shadow-md shadow-cyan-950/50"
                    >
                      AIM REFLEX DRILL
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom touch calibration note */}
            <div className="relative z-10 flex items-center justify-between text-[10px] text-slate-500 font-mono">
              <span>ACTIVE POINTS: {activePoints.length}</span>
              <span>POINTER SPEED: {pointerSpeed}%</span>
            </div>
          </div>

          {/* Test Arena Action Controls */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleSaveAndReset}
              className="bg-[#12121A] hover:bg-[#181926] border border-emerald-500/40 text-emerald-400 font-gamer font-bold text-xs tracking-wider py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <Save className="w-4 h-4" />
              Save & Reset
            </button>

            <button
              onClick={startTapTest}
              className="bg-[#12121A] hover:bg-[#181926] border border-rose-500/40 text-rose-400 font-gamer font-bold text-xs tracking-wider py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Tap Test
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
