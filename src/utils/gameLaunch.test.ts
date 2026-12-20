import test from 'node:test';
import assert from 'node:assert/strict';
import { attemptGameLaunch } from './gameLaunch';

test('attemptGameLaunch tries to open Free Fire before checking package visibility', async () => {
  const calls: string[] = [];
  const result = await attemptGameLaunch('com.dts.freefireth', {
    openUrl: async ({ url }) => {
      calls.push(`open:${url}`);
      return { completed: false };
    },
    canOpenUrl: async ({ url }) => {
      calls.push(`check:${url}`);
      return { value: false };
    },
  });

  assert.deepEqual(calls, ['open:com.dts.freefireth', 'check:com.dts.freefireth']);
  assert.deepEqual(result, { completed: false, packageAvailable: false });
});

test('attemptGameLaunch skips package diagnostics after Android starts the game', async () => {
  let checked = false;
  const result = await attemptGameLaunch('com.dts.freefireth', {
    openUrl: async () => ({ completed: true }),
    canOpenUrl: async () => {
      checked = true;
      return { value: false };
    },
  });

  assert.deepEqual(result, { completed: true });
  assert.equal(checked, false);
});

test('attemptGameLaunch preserves a failed launch when the optional diagnostic fails', async () => {
  const diagnosticError = new Error('Package visibility unavailable');
  const result = await attemptGameLaunch('com.dts.freefireth', {
    openUrl: async () => ({ completed: false }),
    canOpenUrl: async () => {
      throw diagnosticError;
    },
  });

  assert.deepEqual(result, { completed: false, diagnosticError });
});

test('attemptGameLaunch propagates errors from Android launch attempts', async () => {
  const launchError = new Error('Activity could not be started');
  let checked = false;

  await assert.rejects(
    attemptGameLaunch('com.dts.freefireth', {
      openUrl: async () => {
        throw launchError;
      },
      canOpenUrl: async () => {
        checked = true;
        return { value: true };
      },
    }),
    launchError
  );
  assert.equal(checked, false);
});
