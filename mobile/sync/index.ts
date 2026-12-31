/**
 * When the app talks to the server.
 *
 * Three moments, no polling: once at launch (fills in what a new phone is missing),
 * once when the app goes to the background (the last chance before it can be killed),
 * and whenever a screen asks. There is no timer: a background sync every few minutes
 * on a free project burns the request budget for nothing.
 */
import { AppState } from 'react-native';
import { syncNow, lastSync } from './mirror';
import { ensureSession, userId, isPermanent, configured } from './supabase';

export { syncNow, lastSync, pullAll, pushAll, previewRemote, backupLocal } from './mirror';
export { userId, isPermanent, ensureSession, signOut, configured } from './supabase';
export { upgradeToEmailPassword, signInWithPassword, signUpWithPassword, linkedEmail, storedAccount, wasSignedOut } from './supabase';
export { signInWithGoogle, signInWithGoogleIdToken, googleConfigured, googleClientId } from './supabase';

let started = false;

/** Call once, at the top of the app. Does nothing until the project is configured. */
export function startSync(): void {
  if (started || !configured()) return;
  started = true;

  void syncNow();

  AppState.addEventListener('change', (state) => {
    if (state === 'background' || state === 'inactive') void syncNow();
  });
}
