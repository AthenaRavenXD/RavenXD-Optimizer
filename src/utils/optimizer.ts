import { SensitivityPreset, SensitivityProfile, GameItem, DnsPreset, OptimizationEngineState } from '../types';

export const PRESET_CONFIGS: Record<SensitivityPreset, { pointerSpeed: number; touchSensitivity: number; aimAcceleration: number; dragSmoothing: number; gyroSensitivity: number }> = {
  LOW: { pointerSpeed: 20, touchSensitivity: 25, aimAcceleration: 20, dragSmoothing: 75, gyroSensitivity: 30 },
  NORMAL: { pointerSpeed: 45, touchSensitivity: 50, aimAcceleration: 35, dragSmoothing: 60, gyroSensitivity: 45 },
  HIGH: { pointerSpeed: 70, touchSensitivity: 75, aimAcceleration: 55, dragSmoothing: 50, gyroSensitivity: 65 },
  ULTRA: { pointerSpeed: 90, touchSensitivity: 90, aimAcceleration: 75, dragSmoothing: 35, gyroSensitivity: 85 },
  ESPORTS: { pointerSpeed: 100, touchSensitivity: 100, aimAcceleration: 90, dragSmoothing: 20, gyroSensitivity: 100 },
};

/**
 * Calculates a combat score (0-100) based on responsiveness, system state, engine toggles, and latency
 */
export function calculateCombatScore(params: {
  pointerSpeed: number;
  touchSensitivity: number;
  isBoosted: boolean;
  tournamentMode: boolean;
  batteryMode: 'performance' | 'balanced' | 'battery';
  ping: number;
  optEngine?: OptimizationEngineState;
  sniperPrecision?: boolean;
  adaptiveSensitivity?: boolean;
}): number {
  const {
    pointerSpeed,
    touchSensitivity,
    isBoosted,
    tournamentMode,
    batteryMode,
    ping,
    optEngine,
    sniperPrecision,
    adaptiveSensitivity,
  } = params;

  let score = (pointerSpeed * 0.35) + (touchSensitivity * 0.35);

  if (isBoosted) score += 10;
  if (tournamentMode) score += 12;
  if (sniperPrecision) score += 2;
  if (adaptiveSensitivity) score += 2;

  if (optEngine) {
    if (optEngine.touchResponse) score += 3;
    if (optEngine.gpuTurbo) score += 3;
    if (optEngine.cpuPriority) score += 3;
    if (optEngine.ramCleaner) score += 2;
    if (optEngine.netOptimizer) score += 2;
  }

  if (batteryMode === 'performance') score += 6;
  else if (batteryMode === 'battery') score -= 12;

  if (ping <= 25) score += 5;
  else if (ping > 60) score -= Math.min(25, (ping - 60) * 0.4);

  return Math.min(99, Math.max(15, Math.round(score)));
}

/**
 * Calculates effective touch latency in ms based on device & sensitivity settings
 */
export function calculateTouchLatency(params: {
  touchSensitivity: number;
  rapidFireMode: boolean;
  isBoosted: boolean;
  lowEndSurvival: boolean;
  touchResponseBoost?: boolean;
}): number {
  const { touchSensitivity, rapidFireMode, isBoosted, lowEndSurvival, touchResponseBoost } = params;

  let latency = 34 - (touchSensitivity * 0.16);

  if (rapidFireMode) latency -= 3.5;
  if (isBoosted) latency -= 4;
  if (touchResponseBoost) latency -= 2.5;
  if (lowEndSurvival) latency += 2;

  return Math.max(6.5, Number(latency.toFixed(1)));
}

/**
 * Scales pointer input delta for smooth and fast aim simulation
 */
export function scalePointerDelta(
  dx: number,
  dy: number,
  pointerSpeed: number,
  aimAcceleration: number
): { x: number; y: number; speedMultiplier: number } {
  const baseScale = 0.5 + (pointerSpeed / 100) * 2.0;
  const distance = Math.hypot(dx, dy);
  const accelFactor = 1 + ((aimAcceleration / 100) * (Math.min(distance, 50) / 50));
  const finalMultiplier = baseScale * accelFactor;

  return {
    x: dx * finalMultiplier,
    y: dy * finalMultiplier,
    speedMultiplier: Number(finalMultiplier.toFixed(2))
  };
}

export function getDefaultGames(): GameItem[] {
  return [
    {
      id: 'freefire',
      name: 'Free Fire',
      packageName: 'com.dts.freefireth',
      iconType: 'flame',
      accentColor: '#FFB800',
      installed: true,
      autoBoost: true,
      overrides: { pointerSpeed: 75, touchSensitivity: 85, aimAcceleration: 50, dragSmoothing: 45, gyroSensitivity: 60 }
    },
    {
      id: 'freefiremax',
      name: 'Free Fire MAX',
      packageName: 'com.dts.freefiremax',
      iconType: 'flame',
      accentColor: '#FF5722',
      installed: true,
      autoBoost: true,
      overrides: { pointerSpeed: 80, touchSensitivity: 90, aimAcceleration: 60, dragSmoothing: 40, gyroSensitivity: 70 }
    },
    {
      id: 'pubg',
      name: 'PUBG Mobile',
      packageName: 'com.tencent.ig',
      iconType: 'target',
      accentColor: '#EAB308',
      installed: true,
      autoBoost: false,
      overrides: { pointerSpeed: 65, touchSensitivity: 70, aimAcceleration: 40, dragSmoothing: 65, gyroSensitivity: 80 }
    },
    {
      id: 'codm',
      name: 'COD Mobile',
      packageName: 'com.activision.callofduty.shooter',
      iconType: 'zap',
      accentColor: '#10B981',
      installed: true,
      autoBoost: true,
      overrides: { pointerSpeed: 70, touchSensitivity: 80, aimAcceleration: 55, dragSmoothing: 50, gyroSensitivity: 75 }
    },
    {
      id: 'fortnite',
      name: 'Fortnite',
      packageName: 'com.epicgames.fortnite',
      iconType: 'shield',
      accentColor: '#06B6D4',
      installed: false,
      autoBoost: false,
      overrides: { pointerSpeed: 75, touchSensitivity: 75, aimAcceleration: 60, dragSmoothing: 55, gyroSensitivity: 50 }
    },
    {
      id: 'apex',
      name: 'Apex Legends',
      packageName: 'com.ea.gp.apexlegendsmobilefps',
      iconType: 'shield',
      accentColor: '#EF4444',
      installed: false,
      autoBoost: false,
      overrides: { pointerSpeed: 85, touchSensitivity: 85, aimAcceleration: 70, dragSmoothing: 40, gyroSensitivity: 85 }
    },
    {
      id: 'newstate',
      name: 'New State',
      packageName: 'com.pubg.newstate',
      iconType: 'target',
      accentColor: '#8B5CF6',
      installed: false,
      autoBoost: false,
      overrides: { pointerSpeed: 68, touchSensitivity: 72, aimAcceleration: 45, dragSmoothing: 60, gyroSensitivity: 70 }
    },
    {
      id: 'warzone',
      name: 'Warzone',
      packageName: 'com.activision.warzone',
      iconType: 'gamepad',
      accentColor: '#84CC16',
      installed: false,
      autoBoost: false,
      overrides: { pointerSpeed: 72, touchSensitivity: 78, aimAcceleration: 50, dragSmoothing: 55, gyroSensitivity: 80 }
    },
    {
      id: 'deltaforce',
      name: 'Delta Force',
      packageName: 'com.garena.deltaforce',
      iconType: 'shield',
      accentColor: '#F97316',
      installed: false,
      autoBoost: false,
      overrides: { pointerSpeed: 76, touchSensitivity: 80, aimAcceleration: 52, dragSmoothing: 48, gyroSensitivity: 65 }
    }
  ];
}

export function getDefaultDnsPresets(): DnsPreset[] {
  return [
    {
      id: 'cloudflare',
      name: 'Cloudflare DNS',
      primary: '1.1.1.1',
      secondary: '1.0.0.1',
      region: 'Global',
      recommendedFor: 'Public recursive DNS resolver',
      estimatedPing: 24
    },
    {
      id: 'google',
      name: 'Google Public DNS',
      primary: '8.8.8.8',
      secondary: '8.8.4.4',
      region: 'Global',
      recommendedFor: 'Public recursive DNS resolver',
      estimatedPing: 24
    },
    {
      id: 'quad9',
      name: 'Quad9 DNS',
      primary: '9.9.9.9',
      secondary: '149.112.112.112',
      region: 'Global',
      recommendedFor: 'Public recursive DNS with threat blocking',
      estimatedPing: 24
    }
  ];
}

export function getDefaultProfiles(): SensitivityProfile[] {
  return [
    {
      id: 'freefire-esports',
      name: 'Free Fire One-Tap Pro',
      isCustom: false,
      iconName: 'flame',
      pointerSpeed: 82,
      touchSensitivity: 94,
      aimAcceleration: 65,
      dragSmoothing: 42,
      gyroSensitivity: 70,
      rapidFire: true,
      sniperPrecision: false
    },
    {
      id: 'pubg-gyro-god',
      name: 'PUBG Gyro Sniper',
      isCustom: false,
      iconName: 'target',
      pointerSpeed: 68,
      touchSensitivity: 74,
      aimAcceleration: 40,
      dragSmoothing: 65,
      gyroSensitivity: 92,
      rapidFire: false,
      sniperPrecision: true
    },
    {
      id: 'codm-smg-rusher',
      name: 'CODM Close Combat',
      isCustom: false,
      iconName: 'zap',
      pointerSpeed: 80,
      touchSensitivity: 86,
      aimAcceleration: 60,
      dragSmoothing: 48,
      gyroSensitivity: 75,
      rapidFire: true,
      sniperPrecision: false
    }
  ];
}

export function generateAiRecommendation(hardware: {
  deviceMemoryGb?: number;
  hardwareConcurrency?: number;
  screenHz?: number;
}) {
  const memory = hardware.deviceMemoryGb || 6;
  const cores = hardware.hardwareConcurrency || 8;
  const hz = hardware.screenHz || 120;

  let tier: 'High-End Esports' | 'Mid-Range Competitor' | 'Budget Performance' = 'Mid-Range Competitor';
  let recommendedPreset: SensitivityPreset = 'HIGH';
  let recommendedRamBoost = true;
  let recommendedLowEnd = false;

  if (memory >= 8 && cores >= 8) {
    tier = 'High-End Esports';
    recommendedPreset = 'ESPORTS';
    recommendedLowEnd = false;
  } else if (memory <= 4 || cores <= 4) {
    tier = 'Budget Performance';
    recommendedPreset = 'NORMAL';
    recommendedLowEnd = true;
  }

  return {
    tier,
    detectedHardware: `${memory}GB RAM · ${cores} Cores · ${hz}Hz Display`,
    recommendedPreset,
    recommendedLowEnd,
    recommendedRamBoost,
    analysisText: `For ${tier} tier, we tuned touch polling rate to eliminate input delay without overloading your GPU scheduler. Drag smoothing is balanced for fast 180° turns in Free Fire and PUBG.`
  };
}
