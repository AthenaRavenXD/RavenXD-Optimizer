import { getDeviceHardwareId } from './ravenNative';

const ACCOUNT_KEY = 'ravenxd_account_v1';
const TRIAL_KEY = 'ravenxd_device_trial_v1';
const TRIAL_DURATION_MS = 3 * 24 * 60 * 60 * 1000;
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export interface RavenAccount {
  id: string;
  email: string;
  provider: 'email' | 'google' | 'facebook' | 'sandbox';
  accessToken?: string;
}

export interface MembershipStatus {
  plan: 'free' | 'pro';
  trialExpiresAt: number | null;
  trialClaimed: boolean;
}

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const readJson = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key: string, value: unknown): void => {
  localStorage.setItem(key, JSON.stringify(value));
};

const storedTrialKey = (hardwareId: string) => `${TRIAL_KEY}:${hardwareId}`;

export function getCurrentAccount(): RavenAccount | null {
  return readJson<RavenAccount | null>(ACCOUNT_KEY, null);
}

export function getStoredMembership(hardwareId: string): MembershipStatus {
  const trial = readJson<{ expiresAt: number } | null>(storedTrialKey(hardwareId), null);
  return {
    plan: 'free',
    trialExpiresAt: trial?.expiresAt ?? null,
    trialClaimed: Boolean(trial),
  };
}

async function supabaseRequest<T>(path: string, init: RequestInit = {}, accessToken?: string): Promise<T> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('Supabase is not configured.');
  const response = await fetch(`${SUPABASE_URL}${path}`, {
    ...init,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${accessToken || SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });
  const data = await response.json().catch(() => null) as { msg?: string; message?: string; error_description?: string } | null;
  if (!response.ok) {
    throw new Error(data?.msg || data?.message || data?.error_description || `Authentication request failed (${response.status}).`);
  }
  return data as T;
}

function persistSession(data: {
  access_token?: string;
  user?: { id: string; email?: string; app_metadata?: { provider?: string } };
}): RavenAccount {
  if (!data.user?.id) throw new Error('The authentication provider returned no user.');
  const account: RavenAccount = {
    id: data.user.id,
    email: data.user.email || '',
    provider: data.user.app_metadata?.provider === 'google' || data.user.app_metadata?.provider === 'facebook'
      ? data.user.app_metadata.provider
      : 'email',
    ...(data.access_token ? { accessToken: data.access_token } : {}),
  };
  writeJson(ACCOUNT_KEY, account);
  return account;
}

export async function signInWithEmail(email: string, password: string, createAccount: boolean): Promise<RavenAccount> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) throw new Error('Enter your email and password.');
  if (!isSupabaseConfigured) {
    const account: RavenAccount = {
      id: `sandbox:${normalizedEmail}`,
      email: normalizedEmail,
      provider: 'sandbox',
    };
    writeJson(ACCOUNT_KEY, account);
    return account;
  }
  const endpoint = createAccount ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password';
  const data = await supabaseRequest<{
    access_token?: string;
    user?: { id: string; email?: string; app_metadata?: { provider?: string } };
  }>(endpoint, { method: 'POST', body: JSON.stringify({ email: normalizedEmail, password }) });
  if (!data.access_token) {
    throw new Error('Check your email to confirm this account, then sign in.');
  }
  return persistSession(data);
}

export function startOAuth(provider: 'google' | 'facebook'): void {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('Google and Facebook login require Supabase configuration. Use email sandbox mode for local testing.');
  }
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const url = new URL(`${SUPABASE_URL}/auth/v1/authorize`);
  url.searchParams.set('provider', provider);
  url.searchParams.set('redirect_to', redirectTo);
  url.searchParams.set('apikey', SUPABASE_ANON_KEY);
  window.location.assign(url.toString());
}

export async function finishOAuthRedirect(): Promise<RavenAccount | null> {
  if (!window.location.hash.includes('access_token=')) return null;
  const params = new URLSearchParams(window.location.hash.slice(1));
  const accessToken = params.get('access_token');
  if (!accessToken) return null;
  const user = await supabaseRequest<{ id: string; email?: string; app_metadata?: { provider?: string } }>(
    '/auth/v1/user',
    { method: 'GET' },
    accessToken
  );
  const account = persistSession({ access_token: accessToken, user });
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  return account;
}

export function signOut(): void {
  localStorage.removeItem(ACCOUNT_KEY);
}

export async function getMembership(hardwareId: string): Promise<MembershipStatus> {
  const local = getStoredMembership(hardwareId);
  const account = getCurrentAccount();
  if (!isSupabaseConfigured) return local;

  const remote = await supabaseRequest<{
    plan?: 'free' | 'pro';
    trial_expires_at?: string | null;
    trial_claimed?: boolean;
  }[]>('/rest/v1/rpc/get_ravenxd_membership', {
    method: 'POST',
    body: JSON.stringify({ p_device_id: hardwareId }),
  }, account?.accessToken);
  const membership = Array.isArray(remote) ? remote[0] : undefined;
  return {
    plan: membership?.plan === 'pro' ? 'pro' : 'free',
    trialExpiresAt: membership?.trial_expires_at ? Date.parse(membership.trial_expires_at) : null,
    trialClaimed: membership?.trial_claimed ?? local.trialClaimed,
  };
}

export async function claimFreeTrial(hardwareId: string): Promise<MembershipStatus> {
  if (!hardwareId) throw new Error('The device hardware ID is not ready yet.');
  if (!isSupabaseConfigured) {
    if (getStoredMembership(hardwareId).trialClaimed) {
      throw new Error('This device has already claimed its free trial.');
    }
    const expiresAt = Date.now() + TRIAL_DURATION_MS;
    writeJson(storedTrialKey(hardwareId), { expiresAt });
    return { plan: 'free', trialExpiresAt: expiresAt, trialClaimed: true };
  }

  const account = getCurrentAccount();
  const result = await supabaseRequest<{
    claimed?: boolean;
    trial_expires_at?: string | null;
    plan?: 'free' | 'pro';
  }[]>('/rest/v1/rpc/claim_ravenxd_free_trial', {
    method: 'POST',
    body: JSON.stringify({ p_device_id: hardwareId }),
  }, account?.accessToken);
  const trial = Array.isArray(result) ? result[0] : undefined;
  if (!trial?.claimed || !trial.trial_expires_at) {
    throw new Error('This device has already claimed its free trial.');
  }
  writeJson(storedTrialKey(hardwareId), { expiresAt: Date.parse(trial.trial_expires_at) });
  return {
    plan: trial.plan === 'pro' ? 'pro' : 'free',
    trialExpiresAt: Date.parse(trial.trial_expires_at),
    trialClaimed: true,
  };
}

export async function submitTonTransaction(transactionHash: string): Promise<void> {
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(transactionHash.trim())) {
    throw new Error('Enter a valid TON transaction hash.');
  }
  const submissions = readJson<string[]>('ravenxd_ton_transaction_submissions_v1', []);
  writeJson('ravenxd_ton_transaction_submissions_v1', [...new Set([...submissions, transactionHash.trim()])]);
}

export const getDeviceId = getDeviceHardwareId;
