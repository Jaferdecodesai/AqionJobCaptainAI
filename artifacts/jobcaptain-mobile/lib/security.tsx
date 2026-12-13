import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { fonts } from '@/constants/colors';
import { CaptainEmblem, GraffitiWordmark } from '@/components/Brand';

/**
 * Device-side protections:
 * - Biometric app lock (Face ID / fingerprint / device PIN), re-locks after
 *   the app has been in the background for LOCK_AFTER_MS.
 * - Privacy cover while the app is inactive, so the OS app switcher never
 *   snapshots CVs or recruiter addresses.
 * - Showcase mode: masks recruiter addresses and phone numbers so the outbox
 *   can be screenshotted and shared safely.
 */

const LOCK_KEY = 'jc.biometricLock';
const SHOWCASE_KEY = 'jc.showcase';
const LOCK_AFTER_MS = 30_000;

interface SecurityState {
  lockEnabled: boolean;
  biometricsAvailable: boolean;
  setLockEnabled: (v: boolean) => Promise<boolean>;
  showcase: boolean;
  setShowcase: (v: boolean) => void;
}

const SecurityContext = createContext<SecurityState | null>(null);

async function readLock(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  return (await SecureStore.getItemAsync(LOCK_KEY)) === '1';
}

async function authenticate(prompt: string): Promise<boolean> {
  const res = await LocalAuthentication.authenticateAsync({
    promptMessage: prompt,
    cancelLabel: 'Cancel',
    disableDeviceFallback: false,
  });
  return res.success;
}

export function SecurityProvider({ children }: { children: React.ReactNode }) {
  const colors = useColors();
  const [lockEnabled, setLockState] = useState<boolean>(false);
  const [biometricsAvailable, setBiometricsAvailable] = useState<boolean>(false);
  const [locked, setLocked] = useState<boolean>(false);
  const [covered, setCovered] = useState<boolean>(false);
  const [showcase, setShowcaseState] = useState<boolean>(false);
  const backgroundedAt = useRef<number | null>(null);
  const lockRef = useRef<boolean>(false);

  useEffect(() => {
    (async () => {
      const [enabled, hasHw, enrolled, sc] = await Promise.all([
        readLock(),
        Platform.OS === 'web' ? Promise.resolve(false) : LocalAuthentication.hasHardwareAsync(),
        Platform.OS === 'web' ? Promise.resolve(false) : LocalAuthentication.isEnrolledAsync(),
        AsyncStorage.getItem(SHOWCASE_KEY),
      ]);
      lockRef.current = enabled;
      setLockState(enabled);
      setLocked(enabled);
      setBiometricsAvailable(hasHw && enrolled);
      setShowcaseState(sc === '1');
    })();
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setCovered(false);
        const since = backgroundedAt.current;
        backgroundedAt.current = null;
        if (lockRef.current && since && Date.now() - since > LOCK_AFTER_MS) setLocked(true);
      } else {
        setCovered(true);
        if (backgroundedAt.current === null) backgroundedAt.current = Date.now();
      }
    });
    return () => sub.remove();
  }, []);

  const unlock = useCallback(async () => {
    if (await authenticate('Unlock Aqion JobHunter AI')) setLocked(false);
  }, []);

  useEffect(() => {
    if (locked) void unlock();
  }, [locked, unlock]);

  const setLockEnabled = useCallback(async (v: boolean) => {
    if (Platform.OS === 'web') return false;
    // Confirm it's really the owner before changing the lock either way.
    if (!(await authenticate(v ? 'Turn on app lock' : 'Turn off app lock'))) return false;
    await SecureStore.setItemAsync(LOCK_KEY, v ? '1' : '0');
    lockRef.current = v;
    setLockState(v);
    return true;
  }, []);

  const setShowcase = useCallback((v: boolean) => {
    setShowcaseState(v);
    void AsyncStorage.setItem(SHOWCASE_KEY, v ? '1' : '0');
  }, []);

  return (
    <SecurityContext.Provider value={{ lockEnabled, biometricsAvailable, setLockEnabled, showcase, setShowcase }}>
      {children}
      {(locked || covered) && (
        <View style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: colors.background }]}>
          <View style={{ alignItems: 'center', gap: 12 }}>
            <CaptainEmblem size={144} />
            <GraffitiWordmark width={220} />
          </View>
          {locked && !covered && (
            <Pressable
              testID="unlock-button"
              onPress={unlock}
              style={({ pressed }) => [styles.unlock, { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 }]}
            >
              <Feather name="unlock" size={18} color={colors.primaryForeground} />
              <Text style={[styles.unlockText, { color: colors.primaryForeground }]}>Unlock</Text>
            </Pressable>
          )}
        </View>
      )}
    </SecurityContext.Provider>
  );
}

export function useSecurity(): SecurityState {
  const ctx = useContext(SecurityContext);
  if (!ctx) throw new Error('useSecurity must be used inside SecurityProvider');
  return ctx;
}

const styles = StyleSheet.create({
  cover: { alignItems: 'center', justifyContent: 'center', zIndex: 1000, gap: 32 },
  unlock: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 999 },
  unlockText: { fontFamily: fonts.semibold, fontSize: 16 },
});
