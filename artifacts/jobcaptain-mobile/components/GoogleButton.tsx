import React, { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { useSSO } from '@clerk/expo';
import { type Href, useRouter } from 'expo-router';
import { Button } from '@/components/ui';

WebBrowser.maybeCompleteAuthSession();

function useWarmUpBrowser() {
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);
}

/** Google sign-in that both signs up and signs in. */
export function GoogleButton({ onError }: { onError: (msg: string) => void }) {
  useWarmUpBrowser();
  const { startSSOFlow } = useSSO();
  const router = useRouter();
  const [busy, setBusy] = useState<boolean>(false);

  const onPress = useCallback(async () => {
    setBusy(true);
    try {
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: 'oauth_google',
        redirectUrl: AuthSession.makeRedirectUri(),
      });
      if (createdSessionId) {
        await setActive!({
          session: createdSessionId,
          navigate: async ({ session, decorateUrl }) => {
            if (session?.currentTask) return;
            router.replace(decorateUrl('/') as Href);
          },
        });
      } else {
        onError('Google sign-in needs one more step. Try email instead.');
      }
    } catch {
      onError('Google sign-in was cancelled or failed.');
    } finally {
      setBusy(false);
    }
  }, [startSSOFlow, router, onError]);

  return <Button testID="google-sign-in" label="Continue with Google" icon="chrome" variant="ghost" loading={busy} onPress={onPress} />;
}
