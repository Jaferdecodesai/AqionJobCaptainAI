import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect, Stack } from 'expo-router';
import { useAuth } from '@clerk/expo';
import { useQueryClient } from '@tanstack/react-query';
import { setAuthTokenGetter } from '@workspace/api-client-react';
import colors, { fonts } from '@/constants/colors';

export default function AppLayout() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const queryClient = useQueryClient();

  // Every API request carries the Clerk session token as a bearer header.
  setAuthTokenGetter(isSignedIn ? () => getToken() : null);

  useEffect(() => {
    if (!isSignedIn) queryClient.clear();
  }, [isSignedIn, queryClient]);

  if (!isLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.dark.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.dark.primary} />
      </View>
    );
  }
  if (!isSignedIn) return <Redirect href="/sign-in" />;

  const c = colors.dark;
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: c.background },
        headerTintColor: c.foreground,
        headerTitleStyle: { fontFamily: fonts.semibold },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: c.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="match/[id]" options={{ title: 'Job' }} />
      <Stack.Screen name="email/[id]" options={{ title: 'Email' }} />
      <Stack.Screen name="new-post" options={{ title: 'Paste a hiring post', presentation: 'modal' }} />
    </Stack>
  );
}
