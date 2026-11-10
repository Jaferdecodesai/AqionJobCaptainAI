import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';

/** Shown instead of a blank screen when the Expo publishable key was not set. */
export function MissingClerkKey() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View
      testID="missing-clerk-key"
      style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom }]}
    >
      <Text style={[styles.title, { color: colors.foreground }]}>Sign-in is not configured</Text>
      <Text style={[styles.message, { color: colors.mutedForeground }]}>
        This build has no Clerk publishable key. Set EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY to the key from the Clerk dashboard, then restart the app.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingTop: 28,
    gap: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 36,
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 420,
  },
});
