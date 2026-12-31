import React, { useState } from 'react';
import {
  Plus,
  Gamepad2,
  Settings,
  Play,
  Zap,
  Flame,
  Target,
  Shield,
  Crosshair,
  Trophy,
  Trash2,
  Bot,
  Search,
  Smartphone,
} from 'lucide-react';
import { GameItem, SensitivityProfile, DnsPreset, LivePerformanceMetrics } from '../types';
import { generateAiRecommendation } from '../utils/optimizer';
import { getAllLaunchableApps, launchGame, RavenLaunchableApp } from '../utils/ravenNative';
import { matchGameCapabilities } from '../utils/gameMatcher';
import { GameConfigModal } from './GameConfigModal';
import { CreateProfileModal } from './CreateProfileModal';

import { AiCoachModal } from './AiCoachModal';

interface GamesTabProps {
  games: GameItem[];
  profiles: SensitivityProfile[];
  dnsPresets: DnsPreset[];
  activeProfileId: string;
  onSelectActiveProfile: (id: string) => void;
  onSaveCustomProfile: (profile: SensitivityProfile) => void;
  onDeleteCustomProfile: (id: string) => void;
  onSaveGameConfig: (game: GameItem) => void;
  metrics: LivePerformanceMetrics;
  onEmergencyFix: () => void;
  onGameLaunched?: (game: GameItem) => void;
  currentPointerSpeed: number;
  currentTouchSens: number;
  onApplyAiRecommendation?: (rec: ReturnType<typeof generateAiRecommendation>) => void;
  onQuickFixScenario?: (scenario: 'overshoot' | 'lag_heat' | 'high_ping' | 'sniper') => void;
}

export const GamesTab: React.FC<GamesTabProps> = ({
  games,
  profiles,
  dnsPresets,
  activeProfileId,
  onSelectActiveProfile,
  onSaveCustomProfile,
  onDeleteCustomProfile,
  onSaveGameConfig,
  metrics,
  onEmergencyFix,
  onGameLaunched,
  currentPointerSpeed,
  currentTouchSens,
  onApplyAiRecommendation,
  onQuickFixScenario,
}) => {
  const [isCreateProfileOpen, setIsCreateProfileOpen] = useState(false);
  const [isAiCoachOpen, setIsAiCoachOpen] = useState(false);
  const [configTargetGame, setConfigTargetGame] = useState<GameItem | null>(null);
  const [launchFeedback, setLaunchFeedback] = useState<string | null>(null);
  const [launchingPackage, setLaunchingPackage] = useState<string | null>(null);
  const [isAppPickerOpen, setIsAppPickerOpen] = useState(false);
  const [availableApps, setAvailableApps] = useState<RavenLaunchableApp[]>([]);
  const [appSearch, setAppSearch] = useState('');
  const [loadingApps, setLoadingApps] = useState(false);
  const [appPickerError, setAppPickerError] = useState<string | null>(null);



  const customProfiles = profiles.filter((p) => p.isCustom);

  const getIconForType = (type: string) => {
    switch (type) {
      case 'flame':
        return Flame;
      case 'target':
        return Target;
      case 'zap':
        return Zap;
      case 'shield':
        return Shield;
      case 'crosshair':
        return Crosshair;
      case 'trophy':
        return Trophy;
      default:
        return Gamepad2;
    }
  };

  const handleToggleAutoBoost = (e: React.MouseEvent, game: GameItem) => {
    e.stopPropagation();
    const updated = { ...game, autoBoost: !game.autoBoost };
    onSaveGameConfig(updated);
  };

  return (
    <div className="space-y-4 pb-20 animate-fadeIn">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div>
          <h2 className="font-gamer text-2xl font-bold tracking-wider text-white">Games</h2>
          <p className="text-xs text-slate-400 italic">Launch with custom profiles</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={async () => {
              setIsAppPickerOpen(true);
              setLoadingApps(true);
              setAppPickerError(null);
              try {
                setAvailableApps(await getAllLaunchableApps());
              } catch (error) {
                setAppPickerError(error instanceof Error ? error.message : 'Unable to load installed apps.');
              } finally {
                setLoadingApps(false);
              }
            }}
            className="px-3 h-8 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-gamer font-bold text-xs flex items-center gap-1.5"
            title="Browse all installed apps"
          >
            <Smartphone className="w-4 h-4" />
            <span>APP DRAWER</span>
          </button>

          <button
            onClick={() => setIsAiCoachOpen(true)}
            className="px-3 h-8 rounded-full bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-300 font-gamer font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-cyan-500/20 transition-transform active:scale-95"
            title="Open AI Tactical Coach"
          >
            <Bot className="w-4 h-4" />
            <span>AI COACH</span>
          </button>

          <button
            onClick={() => setIsCreateProfileOpen(true)}
            className="w-8 h-8 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-lg shadow-rose-600/40 transition-transform active:scale-95"
            title="Create Custom Profile"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>
      <div className="space-y-2">
        {customProfiles.length === 0 ? (
          <div
            onClick={() => setIsCreateProfileOpen(true)}
            className="bg-[#12121A] hover:bg-[#161722] border border-dashed border-white/10 rounded-2xl p-6 text-center cursor-pointer transition-colors flex flex-col items-center justify-center space-y-2 group"
          >
            <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 group-hover:text-rose-400 group-hover:border-rose-500/40 transition-colors">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <div className="font-gamer italic font-semibold text-sm text-slate-300">
                No Custom Profiles
              </div>
              <div className="text-[11px] text-slate-400">
                Create personalized sensitivity profiles
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {customProfiles.map((cp) => {
              const Icon = getIconForType(cp.iconName || 'flame');
              const isActive = activeProfileId === cp.id;
              return (
                <div
                  key={cp.id}
                  onClick={() => onSelectActiveProfile(cp.id)}
                  className={`bg-[#12121A] hover:bg-[#161722] border rounded-xl p-3 flex items-center justify-between cursor-pointer transition-all ${
                    isActive
                      ? 'border-rose-500/60 shadow-md shadow-rose-500/10 bg-rose-950/20'
                      : 'border-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-rose-950/40 text-rose-400">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-gamer italic font-semibold text-sm text-white flex items-center gap-1.5">
                        <span>{cp.name}</span>
                        {isActive && (
                          <span className="text-[9px] bg-rose-500/30 text-rose-300 font-mono px-1.5 py-0.2 rounded">
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        Speed: {cp.pointerSpeed}% • Sens: {cp.touchSensitivity}% • Aim: {cp.aimAcceleration}%
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteCustomProfile(cp.id);
                      }}
                      className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-white/5"
                      title="Delete Profile"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <h2 className="font-gamer italic uppercase text-xs font-bold tracking-wider text-rose-500 px-1">
          INSTALLED GAMES
        </h2>

        <div className="space-y-2">
          {launchFeedback && <div className="text-[11px] font-mono text-cyan-300 bg-cyan-950/30 border border-cyan-500/20 rounded-lg p-2">{launchFeedback}</div>}
          {games.length === 0 && <div className="text-xs text-slate-400 bg-[#12121A] border border-white/5 rounded-xl p-4">No installed games found. Apps selected by the user will appear here.</div>}
          {games.map((game) => {
            const Icon = getIconForType(game.iconType);
            const isInstalled = game.installed;
            const capabilities = matchGameCapabilities(game.name, game.packageName);
            return (
              <div
                key={game.id}
                className="bg-[#12121A] hover:bg-[#151624] border border-white/5 rounded-xl p-2.5 flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${game.accentColor}20` }}
                  >
                    {game.nativeIcon ? <img src={`data:image/png;base64,${game.nativeIcon}`} alt="" className="w-8 h-8 object-contain" /> : <Icon className="w-5 h-5" style={{ color: game.accentColor }} />}
                  </div>
                  <div className="min-w-0 pr-2">
                    <div className="font-gamer italic font-bold text-sm text-white min-w-0 break-words flex items-center gap-1.5">
                      <span>{game.name}</span>
                      {isInstalled && (
                        <span className="text-[8px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-mono px-1.5 py-0.2 rounded">
                          INSTALLED
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-[10px] text-slate-400 truncate">
                      {game.packageName}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <span className="text-[8px] uppercase tracking-wider font-mono px-1.5 py-0.5 rounded bg-cyan-950/40 text-cyan-300 border border-cyan-500/20">{capabilities.genre.replace('-', ' ')}</span>
                      {capabilities.touchAim && <span className="text-[8px] font-mono text-emerald-300">TOUCH/AIM</span>}
                      {capabilities.refreshRateFps && <span className="text-[8px] font-mono text-amber-300">DISPLAY</span>}
                      {capabilities.dnsAntiLag && <span className="text-[8px] font-mono text-violet-300">DNS</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={(e) => handleToggleAutoBoost(e, game)}
                    title={game.autoBoost ? 'Auto-Boost Enabled' : 'Auto-Boost Disabled'}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                      game.autoBoost
                        ? 'bg-cyan-950/50 text-cyan-400 border border-cyan-500/40'
                        : 'bg-white/5 text-slate-500 border border-white/5'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setConfigTargetGame(game)}
                    title="Configure Game Settings"
                    className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center border border-white/5 transition-colors"
                  >
                    <Settings className="w-3.5 h-3.5" />
                  </button>

                  <button
                    disabled={launchingPackage === game.packageName}
                    onClick={async () => {
                      setLaunchingPackage(game.packageName);
                      setLaunchFeedback(null);
                      try {
                        const result = await launchGame(game.packageName);
                        if (result.launched) {
                          setLaunchFeedback(`Launching ${game.name}...`);
                          onGameLaunched?.(game);
                        } else {
                          setLaunchFeedback(`Unable to launch ${game.name} on this platform.`);
                        }
                      } catch (error) {
                        setLaunchFeedback(error instanceof Error ? error.message : `Unable to launch ${game.name}.`);
                      } finally {
                        setLaunchingPackage(null);
                      }
                    }}
                    title="Launch Game with Optimizer"
                    className="w-9 h-7 rounded-lg flex items-center justify-center text-slate-950 transition-transform active:scale-95 shadow-md"
                    style={{ backgroundColor: game.accentColor }}
                  >
                    <Play className="w-4 h-4 fill-current" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-purple-950/40 via-[#12121A] to-rose-950/40 border border-white/10 p-4 flex items-center justify-between">
        <div className="flex-1 pr-3">
          <div className="font-gamer italic font-bold text-base text-white tracking-wider flex items-center gap-1.5">
            <span>Battle Ready</span>
            <span className="text-[9px] bg-rose-500/20 text-rose-400 font-mono px-1.5 py-0.5 rounded border border-rose-500/30">
              ESPORTS
            </span>
          </div>
          <div className="text-[11px] text-slate-300">
            Games discovered from Android PackageManager. Saved per-game settings are retained.
          </div>
        </div>
        <img
          src="/assets/aistudio/IMG_20261109_232825_12f6f1f8.png"
          alt="RavenXD Emblem"
          className="w-12 h-12 object-contain drop-shadow-[0_0_10px_rgba(244,63,94,0.4)]"
        />
      </div>

      {isAppPickerOpen && (
        <div className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Installed app picker">
          <div className="w-full max-w-md max-h-[82vh] overflow-hidden rounded-2xl border border-cyan-500/30 bg-[#10111a] shadow-2xl flex flex-col">
            <div className="p-4 border-b border-white/10">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-gamer text-white font-bold tracking-wider">INSTALLED APP DRAWER</h3>
                  <p className="text-[10px] text-slate-400">Add any launchable app to RavenXD</p>
                </div>
                <button onClick={() => setIsAppPickerOpen(false)} className="text-slate-400 hover:text-white px-2 py-1" aria-label="Close app picker">✕</button>
              </div>
              <div className="flex items-center gap-2 bg-black/40 border border-white/10 rounded-xl px-3 py-2">
                <Search className="w-4 h-4 text-slate-400" />
                <input value={appSearch} onChange={(event) => setAppSearch(event.target.value)} placeholder="Search installed apps..." className="w-full bg-transparent outline-none text-sm text-white placeholder:text-slate-500" />
              </div>
            </div>
            <div className="overflow-y-auto p-3 space-y-2">
              {loadingApps && <p className="text-xs text-cyan-300 p-3">Loading installed apps…</p>}
              {appPickerError && <p className="text-xs text-rose-300 p-3">{appPickerError}</p>}
              {!loadingApps && !appPickerError && availableApps.filter((app) => app.appName.toLowerCase().includes(appSearch.toLowerCase()) || app.packageName.toLowerCase().includes(appSearch.toLowerCase())).map((app) => {
                const existing = games.some((game) => game.packageName === app.packageName);
                const genre = matchGameCapabilities(app.appName, app.packageName).genre;
                return (
                  <div key={app.packageName} className="flex items-center gap-3 rounded-xl bg-white/[0.03] border border-white/5 p-2.5">
                    <img src={`data:image/png;base64,${app.icon}`} alt="" className="w-9 h-9 object-contain rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-white font-semibold truncate">{app.appName}</div>
                      <div className="text-[9px] text-slate-500 font-mono truncate">{app.packageName}</div>
                      <div className="text-[9px] text-cyan-300 uppercase">{genre.replace('-', ' ')}</div>
                    </div>
                    <button
                      disabled={existing}
                      onClick={() => {
                        const added: GameItem = {
                          id: app.packageName,
                          name: app.appName,
                          packageName: app.packageName,
                          iconType: 'gamepad',
                          accentColor: '#06B6D4',
                          installed: true,
                          nativeIcon: app.icon,
                          autoBoost: false,
                        };
                        onSaveGameConfig(added);
                        setLaunchFeedback(`${app.appName} added to RavenXD.`);
                      }}
                      className="rounded-lg px-3 py-1.5 text-[10px] font-bold font-mono border border-cyan-500/30 bg-cyan-950/40 text-cyan-200 disabled:opacity-40"
                    >
                      {existing ? 'ADDED' : 'ADD'}
                    </button>
                  </div>
                );
              })}
              {!loadingApps && !appPickerError && availableApps.length === 0 && <p className="text-xs text-slate-400 p-3">No launchable apps were returned by Android.</p>}
            </div>
          </div>
        </div>
      )}

      <CreateProfileModal
        isOpen={isCreateProfileOpen}
        onClose={() => setIsCreateProfileOpen(false)}
        onSaveProfile={onSaveCustomProfile}
        initialPointerSpeed={currentPointerSpeed}
        initialTouchSensitivity={currentTouchSens}
      />

      <GameConfigModal
        isOpen={!!configTargetGame}
        onClose={() => setConfigTargetGame(null)}
        game={configTargetGame}
        profiles={profiles}
        dnsPresets={dnsPresets}
        onSaveGameConfig={onSaveGameConfig}
      />

      <AiCoachModal
        isOpen={isAiCoachOpen}
        onClose={() => setIsAiCoachOpen(false)}
        onApplyRecommendation={(rec) => {
          if (onApplyAiRecommendation) onApplyAiRecommendation(rec);
        }}
        onQuickFixScenario={(scenario) => {
          if (onQuickFixScenario) onQuickFixScenario(scenario);
        }}
      />
    </div>
  );
};
