import { describe, it, expect, beforeEach } from 'vitest';
import { useSettingsStore } from '@/stores/settingsStore';
import { useUIStore } from '@/stores/uiStore';
import { hashCredential, verifyCredential, generateMasterPassword } from '@/utils/crypto';

/**
 * Tests for the unlock flow logic used in App.tsx handleUnlock.
 * Tests the credential/master-password verification against stored hashes.
 */
describe('unlock flow', () => {
  beforeEach(() => {
    useSettingsStore.getState().reset();
    useUIStore.getState().setLocked(true);
  });

  it('accepts correct PIN via credentialHash', async () => {
    const pin = '1234';
    const hash = await hashCredential(pin);
    useSettingsStore.getState().setLockScreen({ credentialHash: hash });

    const match = await verifyCredential(pin, hash);
    expect(match).toBe(true);
  });

  it('rejects wrong PIN', async () => {
    const hash = await hashCredential('1234');
    useSettingsStore.getState().setLockScreen({ credentialHash: hash });

    const match = await verifyCredential('0000', hash);
    expect(match).toBe(false);
  });

  it('accepts correct password via credentialHash', async () => {
    const password = 'mySecurePassword!';
    const hash = await hashCredential(password);
    useSettingsStore.getState().setLockScreen({ credentialHash: hash });

    const match = await verifyCredential(password, hash);
    expect(match).toBe(true);
  });

  it('accepts master password when credential is wrong', async () => {
    const pin = '1234';
    const master = generateMasterPassword();

    const [credHash, masterHash] = await Promise.all([
      hashCredential(pin),
      hashCredential(master),
    ]);

    useSettingsStore.getState().setLockScreen({
      credentialHash: credHash,
      masterPasswordHash: masterHash,
    });

    // Wrong PIN
    const matchCred = await verifyCredential('0000', credHash);
    expect(matchCred).toBe(false);

    // Master password works as fallback
    const matchMaster = await verifyCredential(master, masterHash);
    expect(matchMaster).toBe(true);
  });

  it('full handleUnlock simulation: correct PIN unlocks', async () => {
    const pin = '5678';
    const master = generateMasterPassword();

    const [credHash, masterHash] = await Promise.all([
      hashCredential(pin),
      hashCredential(master),
    ]);

    useSettingsStore.getState().setLockScreen({
      credentialHash: credHash,
      masterPasswordHash: masterHash,
    });

    // Simulate handleUnlock logic
    const credential = pin;
    const { credentialHash, masterPasswordHash } = useSettingsStore.getState().lockScreen;

    const [matchCredential, matchMaster] = await Promise.all([
      verifyCredential(credential, credentialHash!),
      masterPasswordHash ? verifyCredential(credential, masterPasswordHash) : Promise.resolve(false),
    ]);

    if (matchCredential || matchMaster) {
      useUIStore.getState().setLocked(false);
    }

    expect(useUIStore.getState().isLocked).toBe(false);
  });

  it('full handleUnlock simulation: master password unlocks', async () => {
    const pin = '5678';
    const master = generateMasterPassword();

    const [credHash, masterHash] = await Promise.all([
      hashCredential(pin),
      hashCredential(master),
    ]);

    useSettingsStore.getState().setLockScreen({
      credentialHash: credHash,
      masterPasswordHash: masterHash,
    });

    // Simulate handleUnlock with master password
    const credential = master;
    const { credentialHash, masterPasswordHash } = useSettingsStore.getState().lockScreen;

    const [matchCredential, matchMasterPw] = await Promise.all([
      verifyCredential(credential, credentialHash!),
      masterPasswordHash ? verifyCredential(credential, masterPasswordHash) : Promise.resolve(false),
    ]);

    if (matchCredential || matchMasterPw) {
      useUIStore.getState().setLocked(false);
    }

    expect(useUIStore.getState().isLocked).toBe(false);
  });

  it('full handleUnlock simulation: wrong credential stays locked', async () => {
    const pin = '5678';
    const master = generateMasterPassword();

    const [credHash, masterHash] = await Promise.all([
      hashCredential(pin),
      hashCredential(master),
    ]);

    useSettingsStore.getState().setLockScreen({
      credentialHash: credHash,
      masterPasswordHash: masterHash,
    });

    // Simulate handleUnlock with wrong credential
    const credential = 'wrong';
    const { credentialHash, masterPasswordHash } = useSettingsStore.getState().lockScreen;

    const [matchCredential, matchMasterPw] = await Promise.all([
      verifyCredential(credential, credentialHash!),
      masterPasswordHash ? verifyCredential(credential, masterPasswordHash) : Promise.resolve(false),
    ]);

    if (matchCredential || matchMasterPw) {
      useUIStore.getState().setLocked(false);
    }

    expect(useUIStore.getState().isLocked).toBe(true);
  });

  it('legacy mode: no credentialHash allows any credential', () => {
    const { credentialHash } = useSettingsStore.getState().lockScreen;
    // No hash stored → legacy mode accepts any non-empty credential
    expect(credentialHash).toBeNull();

    // In handleUnlock, when credentialHash is null, it unlocks immediately
    if (!credentialHash) {
      useUIStore.getState().setLocked(false);
    }

    expect(useUIStore.getState().isLocked).toBe(false);
  });
});
