import { Capacitor, registerPlugin } from '@capacitor/core';

export type RavenPrivilegeMode = 'root' | 'shizuku' | 'standard';

export interface RavenInstalledGame {
  packageName: string;
  appName: string;
  /** PNG icon encoded as base64 without a data-URL prefix. */
  icon: string;
}

export interface RavenDeviceTelemetry {
  batteryTemperatureCelsius: number | null;
  batteryLevelPercent: number | null;
  availableRamBytes: number;
  totalRamBytes: number;
  ramUsagePercent: number | null;
  source: 'android' | 'mock';
}

export interface RavenLaunchResult {
  launched: boolean;
  packageName?: string;
}

interface RavenNativePlugin {
  getInstalledGames(options?: { selectedPackages?: string[] }): Promise<{ games: RavenInstalledGame[] }>;
  launchGame(options: { packageName: string }): Promise<RavenLaunchResult>;
  getDeviceTelemetry(): Promise<RavenDeviceTelemetry>;
  checkPrivilegeMode(): Promise<{ mode: RavenPrivilegeMode }>;
}

const nativePlugin = registerPlugin<RavenNativePlugin>('RavenNative');

const isNative = (): boolean => Capacitor.isNativePlatform();

/**
 * Returns games flagged by Android as games, apps exposing CATEGORY_GAME,
 * and additional installed packages explicitly selected by the user.
 */
export async function getInstalledGames(selectedPackages: string[] = []): Promise<RavenInstalledGame[]> {
  if (!isNative()) return [];
  const response = await nativePlugin.getInstalledGames({ selectedPackages });
  return response.games ?? [];
}

export async function launchGame(packageName: string): Promise<RavenLaunchResult> {
  if (!isNative()) return { launched: false };
  return nativePlugin.launchGame({ packageName });
}

/**
 * Native values are read from Android system services. Web previews return
 * deterministic sample values and identify them with source: "mock".
 */
export async function getDeviceTelemetry(): Promise<RavenDeviceTelemetry> {
  if (!isNative()) {
    return {
      batteryTemperatureCelsius: 31.5,
      batteryLevelPercent: 78,
      availableRamBytes: 2_400_000_000,
      totalRamBytes: 6_000_000_000,
      ramUsagePercent: 60,
      source: 'mock',
    };
  }
  return nativePlugin.getDeviceTelemetry();
}

export async function checkPrivilegeMode(): Promise<RavenPrivilegeMode> {
  if (!isNative()) return 'standard';
  const response = await nativePlugin.checkPrivilegeMode();
  return response.mode;
}
