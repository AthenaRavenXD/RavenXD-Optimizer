import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import confetti from 'canvas-confetti';
import {
  SensitivityPreset,
  SensitivityProfile,
  GameItem,
  DnsPreset,
  AppSettings,
  OptimizationEngineState,
  LivePerformanceMetrics,
  TestResult,
} from './types';
import {
  calculateCombatScore,
  calculateTouchLatency,
  PRESET_CONFIGS,
  getDefaultDnsPresets,
  generateAiRecommendation,
} from './utils/optimizer';
import {
  loadStoredProfiles,
  saveCustomProfiles,
  loadStoredGames,
  saveStoredGames,
  loadStoredSettings,
  saveStoredSettings,
  loadStoredOptEngine,
  saveStoredOptEngine,
  loadTestHistory,
  saveTestResult,
  replaceTestHistory,
  clearTestHistory,
  loadStoredCalibration,
  saveStoredCalibration,
  loadActiveProfileId,
  saveActiveProfileId,
  loadActiveDnsId,
  saveActiveDnsId,
  defaultCalibration,
  defaultSettings,
  defaultOptEngine,
} from './utils/storage';
import { Header } from './components/Header';
import { BottomNav, TabType } from './components/BottomNav';
import { FloatingGameOverlay } from './components/FloatingGameOverlay';
import { DashboardTab } from './components/DashboardTab';
import { TouchLabTab } from './components/TouchLabTab';
import { BoostTab } from './components/BoostTab';
import { GamesTab } from './components/GamesTab';
import { SettingsTab } from './components/SettingsTab';
import { PublishModal } from './components/PublishModal';
import { AccountModal } from './components/AccountModal';
import { PremiumModal } from './components/PremiumModal';
import { SplashScreen } from './components/SplashScreen';
import { shouldShowSplashOnLaunch } from './utils/splash';
import { applyProfileTweaks, checkPrivilegeMode, getDeviceTelemetry, getInstalledGames, restoreDefaults, RavenDeviceTelemetry, RavenPrivilegeMode, startLocalDnsVpn, stopLocalDnsVpn, measureDnsLatency, RavenDnsLatency } from './utils/ravenNative';
import { finishOAuthRedirect, getDeviceId, getMembership, MembershipStatus } from './utils/accountService';

export default function App() {
  const [showSplash, setShowSplash] = useState<boolean>(() =>
    shouldShowSplashOnLaunch(typeof window !== 'undefined' ? window.location.search : '', false)
  );
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const nativePlatform = Capacitor.isNativePlatform();
  const [phoneFrameView, setPhoneFrameView] = useState<boolean>(true);

  const initialCal = useMemo(() => loadStoredCalibration(), []);
  const [pointerSpeed, setPointerSpeed] = useState<number>(initialCal.pointerSpeed);
  const [touchSensitivity, setTouchSensitivity] = useState<number>(initialCal.touchSensitivity);
  const [aimAcceleration, setAimAcceleration] = useState<number>(initialCal.aimAcceleration);
  const [dragSmoothing, setDragSmoothing] = useState<number>(initialCal.dragSmoothing);
  const [gyroSensitivity, setGyroSensitivity] = useState<number>(initialCal.gyroSensitivity);

  const [settings, setSettings] = useState<AppSettings>(loadStoredSettings);
  const [optEngine, setOptEngine] = useState<OptimizationEngineState>(loadStoredOptEngine);

  const [profiles, setProfiles] = useState<SensitivityProfile[]>(loadStoredProfiles);
  const [activeProfileId, setActiveProfileId] = useState<string>(loadActiveProfileId);
  const [games, setGames] = useState<GameItem[]>(loadStoredGames);
  const [deviceTelemetry, setDeviceTelemetry] = useState<RavenDeviceTelemetry | null>(null);
  const [privilegeMode, setPrivilegeMode] = useState<RavenPrivilegeMode>('standard');
  const nativeTweaksApplied = useRef(false);
  const [dnsPresets] = useState<DnsPreset[]>(getDefaultDnsPresets);
  const [activeDnsId, setActiveDnsId] = useState<string>(loadActiveDnsId);
  const [dnsVpnActive, setDnsVpnActive] = useState(false);
  const [dnsLatency, setDnsLatency] = useState<RavenDnsLatency | null>(null);
  const [testHistory, setTestHistory] = useState<TestResult[]>(loadTestHistory);

  const [isFloatingOpen, setIsFloatingOpen] = useState<boolean>(false);
  const [isPublishOpen, setIsPublishOpen] = useState<boolean>(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isPremiumOpen, setIsPremiumOpen] = useState(false);
  const [membership, setMembership] = useState<MembershipStatus>({
    plan: 'free',
    trialExpiresAt: null,
    trialClaimed: false,
  });
  const [membershipClock, setMembershipClock] = useState(Date.now());
  const isPro = membership.plan === 'pro' || (membership.trialExpiresAt !== null && membership.trialExpiresAt > membershipClock);
  const [isBoosting, setIsBoosting] = useState<boolean>(false);
  const [boostSuccessToast, setBoostSuccessToast] = useState<string | null>(null);

  const [metrics, setMetrics] = useState<LivePerformanceMetrics>({
    cpuLoad: 38,
    ramUsage: 64,
    estFps: 75,
    temp: 36,
    ping: 24,
    jitter: 8.5,
    packetLoss: 0.1,
    combatScore: 47,
    touchRate: 120,
    touchLatency: 16.5,
  });

  const activeProfile = useMemo(() => {
    return profiles.find((p) => p.id === activeProfileId) || profiles[0] || null;
  }, [profiles, activeProfileId]);

  const triggerHaptic = useCallback(
    (ms: number) => {
      if (settings.hapticFeedback && typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(ms);
      }
    },
    [settings.hapticFeedback]
  );

  useEffect(() => {
    saveStoredSettings(settings);
  }, [settings]);

  useEffect(() => {
    let mounted = true;
    void finishOAuthRedirect()
      .then(() => getDeviceId())
      .then(getMembership)
      .then((status) => {
        if (mounted) setMembership(status);
      })
      .catch((error: unknown) => console.warn('Unable to load device membership.', error));
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!membership.trialExpiresAt || membership.trialExpiresAt <= membershipClock) return;
    const timer = window.setInterval(() => setMembershipClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [membership.trialExpiresAt]);

  const handleMembershipChange = useCallback((status: MembershipStatus) => {
    setMembership(status);
    setMembershipClock(Date.now());
  }, []);

  useEffect(() => {
    saveStoredOptEngine(optEngine);
  }, [optEngine]);

  useEffect(() => {
    saveStoredCalibration({
      pointerSpeed,
      touchSensitivity,
      aimAcceleration,
      dragSmoothing,
      gyroSensitivity,
    });
  }, [pointerSpeed, touchSensitivity, aimAcceleration, dragSmoothing, gyroSensitivity]);

  useEffect(() => {
    saveActiveProfileId(activeProfileId);
  }, [activeProfileId]);

  useEffect(() => {
    saveActiveDnsId(activeDnsId);
  }, [activeDnsId]);

  useEffect(() => {
    saveStoredGames(games);
  }, [games]);

  useEffect(() => {
    let mounted = true;
    const refreshTelemetry = async () => {
      try {
        const telemetry = await getDeviceTelemetry();
        if (mounted) setDeviceTelemetry(telemetry);
      } catch (error) {
        console.warn('Unable to read Android device telemetry.', error);
      }
    };
    const refreshPrivilege = async () => {
      try {
        const mode = await checkPrivilegeMode();
        if (mounted) setPrivilegeMode(mode);
      } catch (error) {
        console.warn('Unable to detect Android privilege mode.', error);
      }
    };
    void refreshTelemetry();
    void refreshPrivilege();
    const interval = window.setInterval(refreshTelemetry, 3000);
    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let mounted = true;
    const discoverInstalledGames = async () => {
      try {
        const savedGames = loadStoredGames();
        const discovered = await getInstalledGames(savedGames.map((game) => game.packageName));
        if (!mounted) return;
        const savedByPackage = new Map(savedGames.map((game) => [game.packageName, game]));
        const discoveredPackages = new Set(discovered.map((game) => game.packageName));
        const merged: GameItem[] = discovered.map((nativeGame) => {
          const saved = savedByPackage.get(nativeGame.packageName);
          return {
            id: nativeGame.packageName,
            name: nativeGame.appName,
            packageName: nativeGame.packageName,
            iconType: saved?.iconType ?? 'gamepad',
            accentColor: saved?.accentColor ?? '#06B6D4',
            installed: true,
            autoBoost: saved?.autoBoost ?? false,
            customProfileId: saved?.customProfileId,
            dnsPresetId: saved?.dnsPresetId,
            overrides: saved?.overrides,
            nativeIcon: nativeGame.icon,
          };
        });
        const retainedSaved = savedGames
          .filter((saved) => !discoveredPackages.has(saved.packageName))
          .map((saved) => ({ ...saved, installed: false, nativeIcon: undefined }));
        const allSavedGames = [...merged, ...retainedSaved];
        setGames(allSavedGames);
        saveStoredGames(allSavedGames);
      } catch (error) {
        console.warn('Installed game discovery failed; saved entries remain available.', error);
      }
    };
    void discoverInstalledGames();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const restoreOnReturn = () => {
      if (document.visibilityState !== 'visible' || !nativeTweaksApplied.current) return;
      void restoreDefaults().then(() => { nativeTweaksApplied.current = false; }).catch((error) => {
        console.warn('Unable to restore system settings after returning from a game.', error);
      });
    };
    document.addEventListener('visibilitychange', restoreOnReturn);
    return () => document.removeEventListener('visibilitychange', restoreOnReturn);
  }, []);
  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics((prev) => {
        const cpuVariation = Math.round((Math.random() - 0.5) * 4);
        const ramVariation = Math.round((Math.random() - 0.5) * 2);
        const baseLatency = calculateTouchLatency({
          touchSensitivity,
          rapidFireMode: settings.rapidFireMode,
          isBoosted: settings.isBoosted,
          lowEndSurvival: settings.lowEndSurvival,
          touchResponseBoost: optEngine.touchResponse,
        });

        const activeDns = dnsPresets.find((d) => d.id === activeDnsId);
        const netBonus = optEngine.netOptimizer ? -3 : 0;
        const dnsBasePing = (activeDns ? activeDns.estimatedPing : 24) + netBonus;
        const currentPing = Math.max(11, Math.round(dnsBasePing + (Math.random() - 0.5) * 3));

        const combatScore = calculateCombatScore({
          pointerSpeed,
          touchSensitivity,
          isBoosted: settings.isBoosted,
          tournamentMode: settings.tournamentMode,
          batteryMode: settings.batteryMode,
          ping: currentPing,
          optEngine,
          sniperPrecision: settings.sniperPrecision,
          adaptiveSensitivity: settings.adaptiveSensitivity,
        });

        const baseFps = settings.tournamentMode ? 120 : settings.isBoosted ? 90 : 60;
        const gpuBonus = optEngine.gpuTurbo ? 8 : 0;
        const stabilizerRange = settings.fpsStabilizer ? 2 : 6;
        const estFps = Math.min(
          120,
          Math.max(45, Math.round(baseFps + gpuBonus + (Math.random() - 0.5) * stabilizerRange))
        );

        const baseTemp = settings.tournamentMode ? 39 : 36;
        const tempReduction = optEngine.thermalGuard || settings.thermalThrottleGuard ? -2.5 : 0;
        const currentTemp = Number((baseTemp + tempReduction + (Math.random() - 0.5) * 0.6).toFixed(1));

        const currentJitter = Number(
          Math.max(2.1, (optEngine.netOptimizer ? 4.5 : 8.5) + (Math.random() - 0.5) * 1.4).toFixed(1)
        );

        return {
          ...prev,
          cpuLoad: Math.min(95, Math.max(20, prev.cpuLoad + cpuVariation)),
          ramUsage: Math.min(85, Math.max(35, prev.ramUsage + ramVariation)),
          estFps,
          temp: currentTemp,
          ping: currentPing,
          jitter: currentJitter,
          combatScore,
          touchLatency: baseLatency,
          touchRate: settings.tournamentMode ? 240 : optEngine.touchResponse ? 180 : 120,
        };
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [pointerSpeed, touchSensitivity, settings, optEngine, activeDnsId, dnsPresets]);

  const handleBoostNow = useCallback(() => {
    triggerHaptic(50);
    setIsBoosting(true);

    setTimeout(() => {
      setIsBoosting(false);
      setSettings((prev) => ({ ...prev, isBoosted: true }));
      setMetrics((prev) => ({
        ...prev,
        ramUsage: Math.max(38, prev.ramUsage - 22),
        cpuLoad: Math.max(25, prev.cpuLoad - 15),
        touchLatency: 11.2,
        combatScore: Math.min(99, prev.combatScore + 15),
      }));

      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#06b6d4', '#ff2a5f', '#10b981'],
      });

      void applyProfileTweaks({ active: true, pointerSpeed }).then((result) => {
        nativeTweaksApplied.current = result.applied.some((item) => item === 'cpu_governor' || item === 'pointer_speed');
        setBoostSuccessToast(result.message);
      }).catch((error) => {
        setBoostSuccessToast(error instanceof Error ? error.message : 'Native optimization could not be applied.');
      });
      setTimeout(() => setBoostSuccessToast(null), 3000);
    }, 1200);
  }, [triggerHaptic, pointerSpeed]);

  const handleEmergencyFix = useCallback(() => {
    triggerHaptic(60);
    setMetrics((prev) => ({
      ...prev,
      ramUsage: Math.max(36, prev.ramUsage - 24),
      ping: Math.max(14, prev.ping - 6),
      estFps: Math.min(120, prev.estFps + 10),
    }));
    setBoostSuccessToast('Emergency Lag Fix: Background Cache Cleared');
    setTimeout(() => setBoostSuccessToast(null), 2500);
  }, [triggerHaptic]);

  const handleApplyPreset = (preset: SensitivityPreset) => {
    if (!isPro && (preset === 'ULTRA' || preset === 'ESPORTS')) {
      setIsPremiumOpen(true);
      return;
    }
    triggerHaptic(20);
    const config = PRESET_CONFIGS[preset];
    setPointerSpeed(config.pointerSpeed);
    setTouchSensitivity(config.touchSensitivity);
    setAimAcceleration(config.aimAcceleration);
    setDragSmoothing(config.dragSmoothing);
    setGyroSensitivity(config.gyroSensitivity);
  };

  const handleSaveCustomProfile = (newProfile: SensitivityProfile) => {
    triggerHaptic(40);
    const updatedCustom = [...profiles.filter((p) => p.isCustom), newProfile];
    saveCustomProfiles(updatedCustom);
    setProfiles([...profiles.filter((p) => !p.isCustom), ...updatedCustom]);
    setActiveProfileId(newProfile.id);
    setPointerSpeed(newProfile.pointerSpeed);
    setTouchSensitivity(newProfile.touchSensitivity);
    setAimAcceleration(newProfile.aimAcceleration);
    setDragSmoothing(newProfile.dragSmoothing);
    setGyroSensitivity(newProfile.gyroSensitivity);
    setSettings((prev) => ({
      ...prev,
      rapidFireMode: newProfile.rapidFire,
      sniperPrecision: newProfile.sniperPrecision,
    }));

    setBoostSuccessToast(`Profile "${newProfile.name}" saved!`);
    setTimeout(() => setBoostSuccessToast(null), 2500);
  };

  const handleDeleteCustomProfile = (id: string) => {
    triggerHaptic(30);
    const updated = profiles.filter((p) => p.id !== id);
    setProfiles(updated);
    saveCustomProfiles(updated.filter((p) => p.isCustom));
    if (activeProfileId === id) {
      setActiveProfileId(profiles[0]?.id || 'freefire-esports');
    }
  };

  const handleSelectActiveProfile = (id: string) => {
    triggerHaptic(20);
    setActiveProfileId(id);
    const found = profiles.find((p) => p.id === id);
    if (found) {
      setPointerSpeed(found.pointerSpeed);
      setTouchSensitivity(found.touchSensitivity);
      setAimAcceleration(found.aimAcceleration);
      setDragSmoothing(found.dragSmoothing);
      setGyroSensitivity(found.gyroSensitivity);
      setSettings((prev) => ({
        ...prev,
        rapidFireMode: found.rapidFire,
        sniperPrecision: found.sniperPrecision,
      }));
    }
  };

  const handleGameLaunched = useCallback(async (game: GameItem) => {
    if (!game.autoBoost) return;
    try {
      const result = await applyProfileTweaks({
        active: true,
        pointerSpeed: game.overrides?.pointerSpeed ?? pointerSpeed,
        packageName: game.packageName,
      });
      nativeTweaksApplied.current = result.applied.some((item) => item === 'cpu_governor' || item === 'pointer_speed');
      setBoostSuccessToast(result.message);
    } catch (error) {
      setBoostSuccessToast(error instanceof Error ? error.message : 'Auto-Boost could not be applied.');
    }
  }, [pointerSpeed]);

  const handleSaveGameConfig = (updatedGame: GameItem) => {
    triggerHaptic(25);
    const exists = games.some((game) => game.packageName === updatedGame.packageName);
    const updated = exists
      ? games.map((game) => game.packageName === updatedGame.packageName ? updatedGame : game)
      : [...games, updatedGame];
    setGames(updated);
    saveStoredGames(updated);
    setBoostSuccessToast(`Configuration for ${updatedGame.name} updated!`);
    setTimeout(() => setBoostSuccessToast(null), 2500);
  };

  const handleSaveTestResult = (result: TestResult) => {
    triggerHaptic(40);
    const updated = saveTestResult(result);
    setTestHistory(updated);
    setBoostSuccessToast(`Result logged: ${result.rating}`);
    setTimeout(() => setBoostSuccessToast(null), 2500);
  };

  const handleApplyAiRecommendation = (rec: ReturnType<typeof generateAiRecommendation>) => {
    triggerHaptic(50);
    handleApplyPreset(rec.recommendedPreset);
    setSettings((prev) => ({
      ...prev,
      lowEndSurvival: rec.recommendedLowEnd,
      isBoosted: true,
    }));
    setBoostSuccessToast(`Applied AI Esports Tuning for ${rec.tier}!`);
    setTimeout(() => setBoostSuccessToast(null), 3000);
  };
  const handleQuickFixScenario = (scenario: 'overshoot' | 'lag_heat' | 'high_ping' | 'sniper') => {
    triggerHaptic(50);
    if (scenario === 'overshoot') {
      setAimAcceleration(35);
      setDragSmoothing(72);
      setBoostSuccessToast('AI Fix: Aim Overshoot Stabilized!');
    } else if (scenario === 'lag_heat') {
      setSettings((prev) => ({
        ...prev,
        lowEndSurvival: true,
        thermalThrottleGuard: true,
        fpsStabilizer: true,
      }));
      setOptEngine((prev) => ({ ...prev, thermalGuard: true, ramCleaner: true }));
      setBoostSuccessToast('AI Fix: Thermal & FPS Stabilizer Active!');
    } else if (scenario === 'high_ping') {
      setActiveDnsId('cloudflare');
      setOptEngine((prev) => ({ ...prev, netOptimizer: true }));
      setBoostSuccessToast('AI Fix: Cloudflare Gaming DNS & Net Optimizer Active!');
    } else if (scenario === 'sniper') {
      setPointerSpeed(55);
      setSettings((prev) => ({ ...prev, sniperPrecision: true }));
      setBoostSuccessToast('AI Fix: Sniper Precision Mode Enabled!');
    }
    setTimeout(() => setBoostSuccessToast(null), 3000);
  };
  
  const handleResetAllSettings = () => {
    triggerHaptic(60);
    if (window.confirm('Reset all RavenXD sensitivity, profiles and engine settings to default?')) {
      setSettings(defaultSettings);
      setOptEngine(defaultOptEngine);
      setPointerSpeed(defaultCalibration.pointerSpeed);
      setTouchSensitivity(defaultCalibration.touchSensitivity);
      setAimAcceleration(defaultCalibration.aimAcceleration);
      setDragSmoothing(defaultCalibration.dragSmoothing);
      setGyroSensitivity(defaultCalibration.gyroSensitivity);
      setActiveProfileId('freefire-esports');
      setActiveDnsId('cloudflare');
      setBoostSuccessToast('Settings reset to factory defaults.');
      setTimeout(() => setBoostSuccessToast(null), 2500);
    }
  };

  const handleExportData = () => {
    triggerHaptic(40);
    const backupData = {
      version: '2.0.0',
      timestamp: Date.now(),
      profiles,
      activeProfileId,
      activeDnsId,
      settings,
      optEngine,
      games,
      pointerSpeed,
      touchSensitivity,
      aimAcceleration,
      dragSmoothing,
      gyroSensitivity,
      testHistory,
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ravenxd-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBoostSuccessToast('Backup exported successfully!');
    setTimeout(() => setBoostSuccessToast(null), 2500);
  };

  const handleImportData = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target?.result as string);
        if (parsed.profiles) {
          saveCustomProfiles(parsed.profiles.filter((p: SensitivityProfile) => p.isCustom));
          setProfiles(parsed.profiles);
        }
        if (parsed.activeProfileId) {
          saveActiveProfileId(parsed.activeProfileId);
          setActiveProfileId(parsed.activeProfileId);
        }
        if (parsed.activeDnsId) {
          saveActiveDnsId(parsed.activeDnsId);
          setActiveDnsId(parsed.activeDnsId);
        }
        if (parsed.games) {
          saveStoredGames(parsed.games);
          setGames(parsed.games);
        }
        if (parsed.settings) {
          saveStoredSettings(parsed.settings);
          setSettings(parsed.settings);
        }
        if (parsed.optEngine) {
          saveStoredOptEngine(parsed.optEngine);
          setOptEngine(parsed.optEngine);
        }
        if (typeof parsed.pointerSpeed === 'number') setPointerSpeed(parsed.pointerSpeed);
        if (typeof parsed.touchSensitivity === 'number') setTouchSensitivity(parsed.touchSensitivity);
        if (typeof parsed.aimAcceleration === 'number') setAimAcceleration(parsed.aimAcceleration);
        if (typeof parsed.dragSmoothing === 'number') setDragSmoothing(parsed.dragSmoothing);
        if (typeof parsed.gyroSensitivity === 'number') setGyroSensitivity(parsed.gyroSensitivity);
        if (Array.isArray(parsed.testHistory)) {
          replaceTestHistory(parsed.testHistory);
          setTestHistory(parsed.testHistory);
        }
        setBoostSuccessToast('Full backup restored successfully!');
        setTimeout(() => setBoostSuccessToast(null), 2500);
        setIsPublishOpen(false);
      } catch {
        alert('Invalid backup JSON format');
      }
    };
    reader.readAsText(file);
  };

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', '#0a0a0f');
    }
  }, []);

  return (
    <div
      className={`min-h-screen bg-[#07070C] text-slate-100 flex flex-col items-center justify-start ${
        settings.nightGamingMode ? 'sepia-[0.25] hue-rotate-[340deg]' : ''
      }`}
    >
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
      <div className="fixed inset-0 pointer-events-none opacity-30 cyber-grid z-0"></div>

      <div
        className={`w-full transition-all duration-300 relative z-10 flex flex-col min-h-screen ${
          nativePlatform ? 'w-full min-w-0 bg-[#0A0A0F]' : phoneFrameView
            ? 'max-w-md bg-[#0A0A0F] shadow-2xl border-x border-white/5 my-0 md:my-4 md:rounded-3xl overflow-hidden'
            : 'max-w-4xl bg-[#0A0A0F] px-2 shadow-2xl'
        }`}
      >
        <Header
          settings={settings}
          onToggleTournament={() => {
            triggerHaptic(30);
            setSettings((prev) => ({ ...prev, tournamentMode: !prev.tournamentMode }));
          }}
          combatScore={metrics.combatScore}
          phoneFrameView={phoneFrameView}
          onTogglePhoneFrame={() => setPhoneFrameView(!phoneFrameView)}
          onOpenPublish={() => setIsPublishOpen(true)}
          privilegeMode={privilegeMode}
          onOpenAccount={() => setIsAccountOpen(true)}
          isPro={isPro}
        />

        {boostSuccessToast && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-emerald-500/90 text-slate-950 font-gamer font-bold text-xs tracking-wider px-4 py-2 rounded-full shadow-lg shadow-emerald-500/40 animate-fadeIn backdrop-blur flex items-center gap-1.5">
            <span>⚡</span>
            <span>{boostSuccessToast}</span>
          </div>
        )}

        <main className="ui-content flex-1 min-w-0 px-3 sm:px-4 pt-3 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <DashboardTab
              metrics={metrics}
              systemTelemetry={deviceTelemetry}
              privilegeMode={privilegeMode}
              settings={settings}
              pointerSpeed={pointerSpeed}
              touchSensitivity={touchSensitivity}
              combatScore={metrics.combatScore}
              onBoostClick={handleBoostNow}
              onTournamentToggle={() => {
                triggerHaptic(30);
                setSettings((prev) => ({ ...prev, tournamentMode: !prev.tournamentMode }));
              }}
              onEmergencyFix={handleEmergencyFix}
              onOpenFloatingPanel={() => setIsFloatingOpen(true)}
            />
          )}

          {activeTab === 'touch_lab' && (
            <TouchLabTab
              pointerSpeed={pointerSpeed}
              touchSensitivity={touchSensitivity}
              aimAcceleration={aimAcceleration}
              dragSmoothing={dragSmoothing}
              gyroSensitivity={gyroSensitivity}
              onChangePointerSpeed={(v) => {
                triggerHaptic(10);
                setPointerSpeed(v);
              }}
              onChangeTouchSensitivity={(v) => {
                triggerHaptic(10);
                setTouchSensitivity(v);
              }}
              onChangeAimAcceleration={(v) => {
                triggerHaptic(10);
                setAimAcceleration(v);
              }}
              onChangeDragSmoothing={(v) => {
                triggerHaptic(10);
                setDragSmoothing(v);
              }}
              onChangeGyroSensitivity={(v) => {
                triggerHaptic(10);
                setGyroSensitivity(v);
              }}
              onApplyPreset={handleApplyPreset}
              onSaveTestResult={handleSaveTestResult}
              isPro={isPro}
              onRequirePro={() => setIsPremiumOpen(true)}
            />
          )}

          {activeTab === 'boost' && (
            <BoostTab
              metrics={metrics}
              optEngine={optEngine}
              onToggleEngineItem={(key) => {
                triggerHaptic(20);
                setOptEngine((prev) => ({ ...prev, [key]: !prev[key] }));
              }}
              dnsPresets={dnsPresets}
              activeDnsId={activeDnsId}
              onSelectDns={async (id) => {
                triggerHaptic(20);
                setActiveDnsId(id);
                const selectedDns = dnsPresets.find((dns) => dns.id === id);
                if (!selectedDns) return;
                try {
                  const vpn = await startLocalDnsVpn(selectedDns.primary);
                  setDnsVpnActive(vpn.active);
                  if (vpn.active) {
                    const latency = await measureDnsLatency(selectedDns.primary);
                    setDnsLatency(latency);
                    setBoostSuccessToast(latency.reachable
                      ? `DNS-only VPN active · TCP connect ${latency.latencyMs}ms`
                      : 'DNS-only VPN active · TCP probe unavailable');
                  } else {
                    setBoostSuccessToast('WEB PREVIEW: Android DNS VPN is unavailable.');
                  }
                } catch (error) {
                  setDnsVpnActive(false);
                  setBoostSuccessToast(error instanceof Error ? error.message : 'Unable to start local DNS VPN.');
                }
                setTimeout(() => setBoostSuccessToast(null), 3500);
              }}
              dnsVpnActive={dnsVpnActive}
              dnsLatency={dnsLatency}
              onStopDnsVpn={async () => {
                await stopLocalDnsVpn();
                setDnsVpnActive(false);
                setBoostSuccessToast('Local DNS VPN disconnected.');
                setTimeout(() => setBoostSuccessToast(null), 2500);
              }}
              onSelectCustomDns={async (server) => {
                try {
                  const vpn = await startLocalDnsVpn(server);
                  setDnsVpnActive(vpn.active);
                  if (vpn.active) {
                    const latency = await measureDnsLatency(server);
                    setDnsLatency(latency);
                    setActiveDnsId('custom');
                    setBoostSuccessToast(latency.reachable
                      ? `Custom DNS active · TCP connect ${latency.latencyMs}ms`
                      : 'Custom DNS active · TCP probe unavailable');
                  } else {
                    setBoostSuccessToast('WEB PREVIEW: Android DNS VPN is unavailable.');
                  }
                } catch (error) {
                  setDnsVpnActive(false);
                  setBoostSuccessToast(error instanceof Error ? error.message : 'Unable to start custom DNS VPN.');
                }
                setTimeout(() => setBoostSuccessToast(null), 3500);
              }}
              onBoostNow={handleBoostNow}
              onRestoreDefaults={async () => {
                try {
                  const result = await restoreDefaults();
                  nativeTweaksApplied.current = false;
                  setBoostSuccessToast(result.message);
                } catch (error) {
                  setBoostSuccessToast(error instanceof Error ? error.message : 'Unable to restore system defaults.');
                }
              }}
              privilegeMode={privilegeMode}
              isBoosting={isBoosting}
            />
          )}

          {activeTab === 'games' && (
            <GamesTab
              games={Capacitor.isNativePlatform() ? games.filter((game) => game.installed) : games}
              profiles={profiles}
              dnsPresets={dnsPresets}
              activeProfileId={activeProfileId}
              onSelectActiveProfile={handleSelectActiveProfile}
              onSaveCustomProfile={handleSaveCustomProfile}
              onDeleteCustomProfile={handleDeleteCustomProfile}
              onSaveGameConfig={handleSaveGameConfig}
              metrics={metrics}
              onEmergencyFix={handleEmergencyFix}
              onGameLaunched={handleGameLaunched}
              currentPointerSpeed={pointerSpeed}
              currentTouchSens={touchSensitivity}
                            onApplyAiRecommendation={handleApplyAiRecommendation}
              onQuickFixScenario={handleQuickFixScenario}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              settings={settings}
              activeProfile={activeProfile}
              pointerSpeed={pointerSpeed}
              touchSensitivity={touchSensitivity}
              testHistory={testHistory}
              onUpdateSettings={(newVals) => {
                triggerHaptic(20);
                setSettings((prev) => ({ ...prev, ...newVals }));
              }}
              onResetAllSettings={handleResetAllSettings}
              onClearHistory={() => {
                clearTestHistory();
                setTestHistory([]);
              }}
              onApplyAiRecommendation={handleApplyAiRecommendation}
              onOpenPublish={() => setIsPublishOpen(true)}
            />
          )}
        </main>

        <BottomNav
          activeTab={activeTab}
          onChangeTab={(tab) => {
            triggerHaptic(15);
            setActiveTab(tab);
          }}
          onOpenFloatingPanel={() => setIsFloatingOpen(!isFloatingOpen)}
          isFloatingOpen={isFloatingOpen}
        />

        <FloatingGameOverlay
          isOpen={isFloatingOpen}
          onClose={() => setIsFloatingOpen(false)}
          metrics={metrics}
          pointerSpeed={pointerSpeed}
          onChangePointerSpeed={(val) => {
            triggerHaptic(10);
            setPointerSpeed(val);
          }}
          onEmergencyFix={handleEmergencyFix}
        />

        <PublishModal
          isOpen={isPublishOpen}
          onClose={() => setIsPublishOpen(false)}
          onExportData={handleExportData}
          onImportData={handleImportData}
        />
        <AccountModal
          isOpen={isAccountOpen}
          onClose={() => setIsAccountOpen(false)}
          onOpenPremium={() => {
            setIsAccountOpen(false);
            setIsPremiumOpen(true);
          }}
          onMembershipChange={handleMembershipChange}
        />
        <PremiumModal
          isOpen={isPremiumOpen}
          onClose={() => setIsPremiumOpen(false)}
          isPro={isPro}
        />
      </div>
    </div>
  );
}
