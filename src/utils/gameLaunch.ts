export interface GameLaunchPlugin {
  openUrl: (options: { url: string }) => Promise<{ completed: boolean }>;
  canOpenUrl: (options: { url: string }) => Promise<{ value: boolean }>;
}

export type GameLaunchAttempt =
  | { completed: true }
  | { completed: false; packageAvailable?: boolean; diagnosticError?: unknown };

export async function attemptGameLaunch(
  packageName: string,
  launcher: GameLaunchPlugin
): Promise<GameLaunchAttempt> {
  const { completed } = await launcher.openUrl({ url: packageName });
  if (completed) return { completed: true };

  try {
    const { value } = await launcher.canOpenUrl({ url: packageName });
    return { completed: false, packageAvailable: value };
  } catch (diagnosticError) {
    return { completed: false, diagnosticError };
  }
}
