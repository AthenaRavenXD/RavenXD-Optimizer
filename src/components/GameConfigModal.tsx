import React, { useEffect, useState } from 'react';
import { X, Sliders, Zap, Wifi, ShieldCheck, Flame, RotateCcw } from 'lucide-react';
import { GameItem, SensitivityProfile, DnsPreset } from '../types';
import { matchGameCapabilities } from '../utils/gameMatcher';

interface GameConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  game: GameItem | null;
  profiles: SensitivityProfile[];
  dnsPresets: DnsPreset[];
  onSaveGameConfig: (updatedGame: GameItem) => void;
}

export const GameConfigModal: React.FC<GameConfigModalProps> = ({
  isOpen,
  onClose,
  game,
  profiles,
  dnsPresets,
  onSaveGameConfig,
}) => {
  const [autoBoost, setAutoBoost] = useState(game?.autoBoost ?? true);
  const [selectedProfileId, setSelectedProfileId] = useState(game?.customProfileId || profiles[0]?.id || '');
  const [selectedDnsId, setSelectedDnsId] = useState(game?.dnsPresetId || 'cloudflare');
  const [hasOverrides, setHasOverrides] = useState(!!game?.overrides);

  // Overrides state
  const [pointerSpeed, setPointerSpeed] = useState(game?.overrides?.pointerSpeed ?? 75);
  const [touchSensitivity, setTouchSensitivity] = useState(game?.overrides?.touchSensitivity ?? 85);
  const [aimAcceleration, setAimAcceleration] = useState(game?.overrides?.aimAcceleration ?? 50);
  const [dragSmoothing, setDragSmoothing] = useState(game?.overrides?.dragSmoothing ?? 45);
  const [gyroSensitivity, setGyroSensitivity] = useState(game?.overrides?.gyroSensitivity ?? 65);

  // Keep the form state in sync when the modal opens or a different game is selected.
  useEffect(() => {
    if (!isOpen || !game) return;

    setAutoBoost(game.autoBoost ?? true);
    setSelectedProfileId(game.customProfileId || profiles[0]?.id || '');
    setSelectedDnsId(game.dnsPresetId || 'cloudflare');
    setHasOverrides(!!game.overrides);
    setPointerSpeed(game.overrides?.pointerSpeed ?? 75);
    setTouchSensitivity(game.overrides?.touchSensitivity ?? 85);
    setAimAcceleration(game.overrides?.aimAcceleration ?? 50);
    setDragSmoothing(game.overrides?.dragSmoothing ?? 45);
    setGyroSensitivity(game.overrides?.gyroSensitivity ?? 65);
  }, [isOpen, game, profiles]);

  if (!isOpen || !game) return null;
  const capabilities = matchGameCapabilities(game.name, game.packageName);

  const handleSave = () => {
    const updated: GameItem = {
      ...game,
      autoBoost,
      customProfileId: selectedProfileId,
      dnsPresetId: selectedDnsId,
      overrides: hasOverrides
        ? {
            pointerSpeed,
            touchSensitivity,
            aimAcceleration,
            dragSmoothing,
            gyroSensitivity,
          }
        : undefined,
    };
    onSaveGameConfig(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#12121A] border border-white/10 rounded-2xl w-full min-w-0 max-w-md max-h-[90dvh] overflow-y-auto text-white p-5 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
              style={{ backgroundColor: `${game.accentColor}25`, border: `1px solid ${game.accentColor}50` }}
            >
              <Flame className="w-5 h-5" style={{ color: game.accentColor }} />
            </div>
            <div>
              <h2 className="font-gamer text-lg font-bold tracking-wider text-white">
                {game.name}
              </h2>
              <p className="font-mono text-[10px] text-slate-400">{game.packageName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Auto Boost Toggle */}
        <div className="bg-[#181926] border border-white/5 rounded-xl p-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-950/40 text-emerald-400">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <div className="font-gamer text-xs font-bold tracking-wider text-white">
                AUTO-BOOST ON LAUNCH
              </div>
              <div className="text-[11px] text-slate-400">
                Purge RAM & optimize touch when game starts
              </div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={autoBoost}
            onChange={(e) => setAutoBoost(e.target.checked)}
            className="w-5 h-5 accent-emerald-500 rounded cursor-pointer"
          />
        </div>

        {capabilities.touchAim ? (
          <>
            <div className="space-y-1.5">
                      <label className="text-xs font-gamer uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-rose-400" />
                        Assigned Sensitivity Profile
                      </label>
                      <select
                        value={selectedProfileId}
                        onChange={(e) => setSelectedProfileId(e.target.value)}
                        className="w-full bg-[#181926] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-sans text-white focus:outline-none focus:border-rose-500"
                      >
                        {profiles.map((p) => (
                          <option key={p.id} value={p.id} className="bg-[#12121A] text-white">
                            {p.name} {p.isCustom ? '(Custom)' : '(Preset)'} — Sens: {p.touchSensitivity}%, Speed: {p.pointerSpeed}%
                          </option>
                        ))}
                      </select>
                    </div>
          </>
        ) : null}

        {capabilities.dnsAntiLag ? (
          <>
            <div className="space-y-1.5">
                      <label className="text-xs font-gamer uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                        <Wifi className="w-3.5 h-3.5 text-cyan-400" />
                        DNS Resolver Preset
                      </label>
                      <select
                        value={selectedDnsId}
                        onChange={(e) => setSelectedDnsId(e.target.value)}
                        className="w-full bg-[#181926] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-sans text-white focus:outline-none focus:border-cyan-400"
                      >
                        {dnsPresets.map((d) => (
                          <option key={d.id} value={d.id} className="bg-[#12121A] text-white">
                            {d.name} ({d.region}) — {d.primary}
                          </option>
                        ))}
                      </select>
                    </div>
          </>
        ) : null}

        {capabilities.touchAim ? (
          <>
            <div className="space-y-3 pt-1 border-t border-white/10">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-gamer text-xs font-bold tracking-wider text-slate-200">
                            GAME-SPECIFIC SENSITIVITY OVERRIDES
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setHasOverrides(!hasOverrides)}
                          className={`text-[10px] font-mono px-2 py-0.5 rounded border transition-colors ${
                            hasOverrides
                              ? 'border-rose-500 text-rose-400 bg-rose-950/40'
                              : 'border-white/10 text-slate-400'
                          }`}
                        >
                          {hasOverrides ? 'ENABLED' : 'USE GLOBAL'}
                        </button>
                      </div>
            
                      {hasOverrides && (
                        <div className="space-y-3 bg-[#181926]/70 p-3 rounded-xl border border-white/5 animate-fadeIn">
                          {/* Pointer Speed Override */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs font-gamer">
                              <span className="text-slate-300">Pointer Speed Override</span>
                              <span className="font-mono text-rose-400 font-bold">{pointerSpeed}%</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={pointerSpeed}
                              onChange={(e) => setPointerSpeed(Number(e.target.value))}
                              className="w-full accent-rose-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                            />
                          </div>
            
                          {/* Touch Sensitivity Override */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs font-gamer">
                              <span className="text-slate-300">Touch Sensitivity Override</span>
                              <span className="font-mono text-cyan-400 font-bold">{touchSensitivity}%</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={touchSensitivity}
                              onChange={(e) => setTouchSensitivity(Number(e.target.value))}
                              className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                            />
                          </div>
            
                          {/* Aim Acceleration Override */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs font-gamer">
                              <span className="text-slate-300">Aim Acceleration Override</span>
                              <span className="font-mono text-amber-400 font-bold">{aimAcceleration}%</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={aimAcceleration}
                              onChange={(e) => setAimAcceleration(Number(e.target.value))}
                              className="w-full accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                            />
                          </div>
            
                          {/* Drag Smoothing Override */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs font-gamer">
                              <span className="text-slate-300">Drag Smoothing Override</span>
                              <span className="font-mono text-emerald-400 font-bold">{dragSmoothing}%</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={dragSmoothing}
                              onChange={(e) => setDragSmoothing(Number(e.target.value))}
                              className="w-full accent-emerald-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                            />
                          </div>
            
                          {/* Gyro Sensitivity Override */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs font-gamer">
                              <span className="text-slate-300">Gyro Sensitivity Override</span>
                              <span className="font-mono text-orange-400 font-bold">{gyroSensitivity}%</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={gyroSensitivity}
                              onChange={(e) => setGyroSensitivity(Number(e.target.value))}
                              className="w-full accent-orange-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                            />
                          </div>
                        </div>
                      )}
                    </div>
          </>
        ) : (
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-[10px] text-slate-400">
            {capabilities.explanation} Touch/aim sliders are hidden because this app's detected genre does not require them.
          </div>
        )}

        {/* Buttons */}
        <div className="pt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-white/10 text-slate-300 hover:bg-white/5 font-gamer text-xs font-bold tracking-wider"
          >
            CANCEL
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-gamer text-xs font-bold tracking-wider shadow-lg shadow-emerald-600/30"
          >
            SAVE CONFIG
          </button>
        </div>
      </div>
    </div>
  );
};
