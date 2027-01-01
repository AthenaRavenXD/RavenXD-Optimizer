import { AppSettings, SensitivityProfile, GameItem, OptimizationEngineState, TestResult } from '../types';
import { getDefaultProfiles, getDefaultGames } from './optimizer';

export const STORAGE_KEYS = {
  PROFILES: 'ravenxd_profiles_v2',
  ACTIVE_PROFILE_ID: 'ravenxd_active_profile_id_v2',
  POINTER_SPEED: 'ravenxd_pointer_speed_v2',
  TOUCH_SENSITIVITY: 'ravenxd_touch_sens_v2',
  AIM_ACCELERATION: 'ravenxd_aim_accel_v2',
  DRAG_SMOOTHING: 'ravenxd_drag_smoothing_v2',
  GYRO_SENSITIVITY: 'ravenxd_gyro_sens_v2',
  SETTINGS: 'ravenxd_settings_v2',
  OPTIMIZATION_ENGINE: 'ravenxd_opt_engine_v2',
  GAMES: 'ravenxd_games_v2',
  ACTIVE_DNS: 'ravenxd_active_dns_v2',
  RELAY_PROFILES: 'ravenxd_relay_profiles_v1',
  ACTIVE_RELAY_PROFILE_ID: 'ravenxd_active_relay_profile_id_v1',
  TEST_HISTORY: 'ravenxd_test_history_v2',
};

export interface CalibrationValues {
  pointerSpeed: number;
  touchSensitivity: number;
  aimAcceleration: number;
  dragSmoothing: number;
  gyroSensitivity: number;
}

export const defaultCalibration: CalibrationValues = {
  pointerSpeed: 50,
  touchSensitivity: 60,
  aimAcceleration: 40,
  dragSmoothing: 60,
  gyroSensitivity: 45,
};

// Safe localStorage wrapper (acts like AsyncStorage for web)
export const storage = {
  getItem: <T>(key: string, defaultValue: T): T => {
    try {
      if (typeof window === 'undefined') return defaultValue;
      const raw = localStorage.getItem(key);
      if (!raw) return defaultValue;
      return JSON.parse(raw);
    } catch {
      return defaultValue;
    }
  },

  setItem: <T>(key: string, value: T): void => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(key, JSON.stringify(value));
      }
    } catch (e) {
      console.warn('Storage error:', e);
    }
  },

  getNumber: (key: string, defaultValue: number): number => {
    try {
      if (typeof window === 'undefined') return defaultValue;
      const raw = localStorage.getItem(key);
      if (raw === null) return defaultValue;
      const num = Number(raw);
      return Number.isNaN(num) ? defaultValue : num;
    } catch {
      return defaultValue;
    }
  },

  setNumber: (key: string, value: number): void => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(key, value.toString());
      }
    } catch (e) {
      console.warn('Storage error:', e);
    }
  },

  getString: (key: string, defaultValue: string): string => {
    try {
      if (typeof window === 'undefined') return defaultValue;
      const raw = localStorage.getItem(key);
      return raw !== null ? raw : defaultValue;
    } catch {
      return defaultValue;
    }
  },

  setString: (key: string, value: string): void => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(key, value);
      }
    } catch (e) {
      console.warn('Storage error:', e);
    }
  }
};

export const defaultSettings: AppSettings = {
  batteryMode: 'balanced',
  hapticFeedback: true,
  rapidFireMode: false,
  adaptiveSensitivity: true,
  sniperPrecision: false,
  edgeRejection: true,
  palmRejection: true,
  thermalThrottleGuard: false,
  fpsStabilizer: false,
  nightGamingMode: false,
  focusMode: true,
  lowEndSurvival: false,
  tournamentMode: false,
  isBoosted: true,
};

export const defaultOptEngine: OptimizationEngineState = {
  touchResponse: true,
  gpuTurbo: true,
  ramCleaner: true,
  cpuPriority: true,
  thermalGuard: false,
  netOptimizer: true,
};

export function loadStoredCalibration(): CalibrationValues {
  return {
    pointerSpeed: storage.getNumber(STORAGE_KEYS.POINTER_SPEED, defaultCalibration.pointerSpeed),
    touchSensitivity: storage.getNumber(STORAGE_KEYS.TOUCH_SENSITIVITY, defaultCalibration.touchSensitivity),
    aimAcceleration: storage.getNumber(STORAGE_KEYS.AIM_ACCELERATION, defaultCalibration.aimAcceleration),
    dragSmoothing: storage.getNumber(STORAGE_KEYS.DRAG_SMOOTHING, defaultCalibration.dragSmoothing),
    gyroSensitivity: storage.getNumber(STORAGE_KEYS.GYRO_SENSITIVITY, defaultCalibration.gyroSensitivity),
  };
}

export function saveStoredCalibration(vals: CalibrationValues): void {
  storage.setNumber(STORAGE_KEYS.POINTER_SPEED, vals.pointerSpeed);
  storage.setNumber(STORAGE_KEYS.TOUCH_SENSITIVITY, vals.touchSensitivity);
  storage.setNumber(STORAGE_KEYS.AIM_ACCELERATION, vals.aimAcceleration);
  storage.setNumber(STORAGE_KEYS.DRAG_SMOOTHING, vals.dragSmoothing);
  storage.setNumber(STORAGE_KEYS.GYRO_SENSITIVITY, vals.gyroSensitivity);
}

export function loadActiveProfileId(): string {
  return storage.getString(STORAGE_KEYS.ACTIVE_PROFILE_ID, 'freefire-esports');
}

export function saveActiveProfileId(id: string): void {
  storage.setString(STORAGE_KEYS.ACTIVE_PROFILE_ID, id);
}

export function loadActiveDnsId(): string {
  return storage.getString(STORAGE_KEYS.ACTIVE_DNS, 'cloudflare');
}

export function saveActiveDnsId(id: string): void {
  storage.setString(STORAGE_KEYS.ACTIVE_DNS, id);
}

export function loadStoredProfiles(): SensitivityProfile[] {
  const custom = storage.getItem<SensitivityProfile[]>(STORAGE_KEYS.PROFILES, []);
  const defaults = getDefaultProfiles();
  return [...defaults, ...custom];
}

export function saveCustomProfiles(customProfiles: SensitivityProfile[]): void {
  storage.setItem(STORAGE_KEYS.PROFILES, customProfiles);
}

export function loadStoredGames(): GameItem[] {
  const stored = storage.getItem<GameItem[]>(STORAGE_KEYS.GAMES, []);
  const defaults = getDefaultGames();
  if (!stored || stored.length === 0) return defaults;
  const storedByPackage = new Map(stored.map((game) => [game.packageName, game]));
  const defaultPackages = new Set(defaults.map((game) => game.packageName));
  const mergedDefaults = defaults.map((def) => {
    const match = storedByPackage.get(def.packageName) ?? stored.find((game) => game.id === def.id);
    return match ? { ...def, ...match, packageName: def.packageName } : def;
  });
  const userAddedGames = stored.filter((game) => !defaultPackages.has(game.packageName));
  return [...mergedDefaults, ...userAddedGames];
}

export function saveStoredGames(games: GameItem[]): void {
  storage.setItem(STORAGE_KEYS.GAMES, games);
}

export function loadStoredSettings(): AppSettings {
  return storage.getItem<AppSettings>(STORAGE_KEYS.SETTINGS, defaultSettings);
}

export function saveStoredSettings(settings: AppSettings): void {
  storage.setItem(STORAGE_KEYS.SETTINGS, settings);
}

export function loadStoredOptEngine(): OptimizationEngineState {
  return storage.getItem<OptimizationEngineState>(STORAGE_KEYS.OPTIMIZATION_ENGINE, defaultOptEngine);
}

export function saveStoredOptEngine(state: OptimizationEngineState): void {
  storage.setItem(STORAGE_KEYS.OPTIMIZATION_ENGINE, state);
}

export function loadTestHistory(): TestResult[] {
  return storage.getItem<TestResult[]>(STORAGE_KEYS.TEST_HISTORY, []);
}

export function saveTestResult(result: TestResult): TestResult[] {
  const current = loadTestHistory();
  const updated = [result, ...current].slice(0, 20);
  storage.setItem(STORAGE_KEYS.TEST_HISTORY, updated);
  return updated;
}

export function replaceTestHistory(history: TestResult[]): void {
  storage.setItem(STORAGE_KEYS.TEST_HISTORY, history.slice(0, 20));
}

export function clearTestHistory(): void {
  storage.setItem(STORAGE_KEYS.TEST_HISTORY, []);
}
