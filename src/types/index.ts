export type SensitivityPreset = 'LOW' | 'NORMAL' | 'HIGH' | 'ULTRA' | 'ESPORTS';

export interface SensitivityProfile {
  id: string;
  name: string;
  isCustom?: boolean;
  iconName?: string; // 'flame' | 'crosshair' | 'target' | 'shield' | 'trophy' | 'zap' | 'skull'
  pointerSpeed: number; // 0-100
  touchSensitivity: number; // 0-100
  aimAcceleration: number; // 0-100
  dragSmoothing: number; // 0-100
  gyroSensitivity: number; // 0-100
  rapidFire: boolean;
  sniperPrecision: boolean;
}

export interface GameItem {
  id: string;
  name: string;
  packageName: string;
  iconType: 'flame' | 'crosshair' | 'target' | 'shield' | 'zap' | 'gamepad' | 'radar';
  accentColor: string;
  installed: boolean;
  nativeIcon?: string;
  autoBoost: boolean;
  customProfileId?: string;
  dnsPresetId?: string;
  overrides?: {
    pointerSpeed?: number;
    touchSensitivity?: number;
    aimAcceleration?: number;
    dragSmoothing?: number;
    gyroSensitivity?: number;
  };
}

export interface DnsPreset {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  region: string;
  recommendedFor: string;
  estimatedPing: number;
}

export interface OptimizationEngineState {
  touchResponse: boolean;
  gpuTurbo: boolean;
  ramCleaner: boolean;
  cpuPriority: boolean;
  thermalGuard: boolean;
  netOptimizer: boolean;
}

export interface AppSettings {
  batteryMode: 'performance' | 'balanced' | 'battery';
  hapticFeedback: boolean;
  rapidFireMode: boolean;
  adaptiveSensitivity: boolean;
  sniperPrecision: boolean;
  edgeRejection: boolean;
  palmRejection: boolean;
  thermalThrottleGuard: boolean;
  fpsStabilizer: boolean;
  nightGamingMode: boolean;
  focusMode: boolean;
  lowEndSurvival: boolean;
  tournamentMode: boolean;
  isBoosted: boolean;
}

export interface TestResult {
  id: string;
  timestamp: number;
  type: 'tap_speed' | 'swipe_speed' | 'aim_accuracy';
  score: number;
  touchesDetected: number;
  avgLatencyMs: number;
  rating: string;
}

export interface LivePerformanceMetrics {
  cpuLoad: number; // %
  ramUsage: number; // %
  estFps: number; // fps
  temp: number; // Celsius
  ping: number; // ms
  jitter: number; // ms
  packetLoss: number; // %
  combatScore: number;
  touchRate: number; // Hz (e.g. 120Hz, 240Hz)
  touchLatency: number; // ms
}
