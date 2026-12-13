import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ClerkProvider, useAuth } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { setBaseUrl } from '@workspace/api-client-react';
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
  useFonts,
} from '@expo-google-fonts/dm-sans';
import { DMMono_400Regular, DMMono_500Medium } from '@expo-google-fonts/dm-mono';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { ActivityIndicator, Text, View } from 'react-native';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { MissingClerkKey } from '@/components/MissingClerkKey';
import { MobileFixture } from '@/components/MobileFixture';
import { SecurityProvider } from '@/lib/security';
import colors from '@/constants/colors';
import { configuredPublishableKey } from '@workspace/clerk-publishable-key';
import { CaptainEmblem, GraffitiWordmark } from '@/components/Brand';

SplashScreen.preventAutoHideAsync();

const domain = process.env.EXPO_PUBLIC_DOMAIN;
if (domain) setBaseUrl(`https://${domain}`);

const publishableKey = configuredPublishableKey(process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY);
const proxyUrl = process.env.EXPO_PUBLIC_CLERK_PROXY_URL || undefined;

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 20_000, retry: 1 } },
});

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.dark.background } }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(app)" />
    </Stack>
  );
}

function AuthReadyNav() {
  const { isLoaded } = useAuth();
  if (!isLoaded) return (
    <View style={{ flex: 1, backgroundColor: colors.dark.background, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <CaptainEmblem size={80} />
      <GraffitiWordmark width={200} />
      <ActivityIndicator color={colors.dark.primary} size="large" accessibilityLabel="Loading secure sign-in" />
      <Text style={{ color: colors.dark.foreground, fontFamily: 'DMSans_500Medium', fontSize: 17 }}>Opening Aqion JobHunter AI…</Text>
    </View>
  );
  return <RootLayoutNav />;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    DMMono_400Regular,
    DMMono_500Medium,
  });

  useEffect(() => {
    if (!publishableKey || fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError, publishableKey]);

  if (!publishableKey) {
    return (
      <SafeAreaProvider>
        <View style={{ flex: 1, backgroundColor: colors.dark.background }}>
          <MissingClerkKey />
          <MobileFixture />
        </View>
      </SafeAreaProvider>
    );
  }

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.dark.background }}>
            <KeyboardProvider>
              <SecurityProvider>
                <StatusBar style="dark" />
                <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache} proxyUrl={proxyUrl}>
                  <AuthReadyNav />
                </ClerkProvider>
              </SecurityProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
