import { Capacitor, registerPlugin } from '@capacitor/core';

export type RavenPrivilegeMode = 'root' | 'standard';

export interface RavenInstalledGame {
  packageName: string;
  appName: string;
  /** PNG icon encoded as base64 without a data-URL prefix. */
  icon: string;
}

export interface RavenLaunchableApp extends RavenInstalledGame {}

export interface RavenDeviceTelemetry {
  batteryTemperatureCelsius: number | null;
  batteryLevelPercent: number | null;
  availableRamBytes: number;
  totalRamBytes: number;
  ramUsagePercent: number | null;
  displayRefreshRateHz?: number | null;
  source: 'android' | 'mock';
}

export interface RavenApplyProfileOptions {
  active: boolean;
  pointerSpeed?: number;
  packageName?: string;
  killBackgroundApps?: boolean;
}

export interface RavenApplyProfileResult {
  mode: RavenPrivilegeMode;
  applied: string[];
  skipped: string[];
  requiresUserAction: boolean;
  message: string;
}

export interface RavenLaunchResult {
  launched: boolean;
  packageName?: string;
}

interface RavenNativePlugin {
  getDeviceHardwareId(): Promise<{ hardwareId: string }>;
  getInstalledGames(options?: { selectedPackages?: string[] }): Promise<{ games: RavenInstalledGame[] }>;
  getAllLaunchableApps(): Promise<{ apps: RavenLaunchableApp[] }>;
  launchGame(options: { packageName: string }): Promise<RavenLaunchResult>;
  getDeviceTelemetry(): Promise<RavenDeviceTelemetry>;
  checkPrivilegeMode(): Promise<{ mode: RavenPrivilegeMode }>;
  applyProfileTweaks(options: RavenApplyProfileOptions): Promise<RavenApplyProfileResult>;
  restoreDefaults(): Promise<RavenApplyProfileResult>;
  startDnsVpn(options: { dnsServer: string }): Promise<{ active: boolean; dnsServer: string; scope: string }>;
  stopDnsVpn(): Promise<{ active: boolean }>;
  measureDnsLatency(options: { dnsServer: string }): Promise<{ reachable: boolean; latencyMs: number | null; method: string; port: number; error: string }>;
  measureEndpointLatency(options: { host: string; port: number }): Promise<RavenEndpointLatency>;
}

const nativePlugin = registerPlugin<RavenNativePlugin>('RavenNative');

const isNative = (): boolean => Capacitor.isNativePlatform();

/** Stable privacy-preserving identifier; the raw Android ID is never exposed. */
export async function getDeviceHardwareId(): Promise<string> {
  if (isNative()) {
    const { hardwareId } = await nativePlugin.getDeviceHardwareId();
    return hardwareId;
  }

  const fallback = 'ravenxd-web-preview-device-v1';
  try {
    const data = new TextEncoder().encode(fallback);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  } catch {
    return '8bed02265aa39f1cf6ad89dd956e787dfa5bba61907317dcf280fd5e047374e2';
  }
}

/**
 * Returns games flagged by Android as games, apps exposing CATEGORY_GAME,
 * and additional installed packages explicitly selected by the user.
 */
export async function getInstalledGames(selectedPackages: string[] = []): Promise<RavenInstalledGame[]> {
  if (!isNative()) return [];
  const response = await nativePlugin.getInstalledGames({ selectedPackages });
  return response.games ?? [];
}

/** Returns every installed app that exposes a launcher activity. */
export async function getAllLaunchableApps(): Promise<RavenLaunchableApp[]> {
  if (!isNative()) return [];
  const response = await nativePlugin.getAllLaunchableApps();
  return response.apps ?? [];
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
      displayRefreshRateHz: 60,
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


/** Apply only operations supported by the active Android privilege tier. */
export async function applyProfileTweaks(options: RavenApplyProfileOptions): Promise<RavenApplyProfileResult> {
  if (!isNative()) {
    return { mode: 'standard', applied: ['memory_status_refresh'], skipped: ['system_settings'], requiresUserAction: true, message: 'WEB PREVIEW: no Android system settings were changed.' };
  }
  return nativePlugin.applyProfileTweaks(options);
}


export interface RavenDnsLatency {
  reachable: boolean;
  latencyMs: number | null;
  method: 'tcp-connect';
  port: number;
  error: string;
}

export interface RavenEndpointLatency {
  reachable: boolean;
  latencyMs: number | null;
  method: 'tcp-connect';
  host: string;
  port: number;
  error: string;
}

export async function startLocalDnsVpn(dnsServer: string): Promise<{ active: boolean; dnsServer?: string; scope?: string }> {
  if (!isNative()) return { active: false };
  return nativePlugin.startDnsVpn({ dnsServer });
}

export async function stopLocalDnsVpn(): Promise<{ active: boolean }> {
  if (!isNative()) return { active: false };
  return nativePlugin.stopDnsVpn();
}

/** Measures TCP connection establishment to the resolver on port 53; this is not ICMP ping. */
export async function measureDnsLatency(dnsServer: string): Promise<RavenDnsLatency> {
  if (!isNative()) return { reachable: false, latencyMs: null, method: 'tcp-connect', port: 53, error: 'web-preview' };
  const result = await nativePlugin.measureDnsLatency({ dnsServer });
  return { ...result, method: 'tcp-connect' };
}

/** Measures TCP connection establishment to a custom host and port on Android. */
export async function measureEndpointLatency(host: string, port: number): Promise<RavenEndpointLatency> {
  if (!isNative()) {
    return { reachable: false, latencyMs: null, method: 'tcp-connect', host, port, error: 'web-preview' };
  }
  const result = await nativePlugin.measureEndpointLatency({ host, port });
  return { ...result, method: 'tcp-connect' };
}

/** Restore the values captured before the last privileged boost. */
export async function restoreDefaults(): Promise<RavenApplyProfileResult> {
  if (!isNative()) {
    return { mode: 'standard', applied: [], skipped: ['system_settings'], requiresUserAction: false, message: 'WEB PREVIEW: no Android system settings needed restoring.' };
  }
  return nativePlugin.restoreDefaults();
}
