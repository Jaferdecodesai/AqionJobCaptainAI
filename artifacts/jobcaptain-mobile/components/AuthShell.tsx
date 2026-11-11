import React from 'react';
import { Image, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { useColors } from '@/hooks/useColors';
import { fonts } from '@/constants/colors';
import { useTopInset } from '@/components/ui';

export function AuthShell({ children, tagline }: { children: React.ReactNode; tagline?: string }) {
  const colors = useColors();
  const top = useTopInset();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <LinearGradient
        colors={['rgba(103,61,230,0.14)', 'rgba(247,243,236,0)']}
        style={[StyleSheet.absoluteFill, { height: 420 }]}
      />
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={{ paddingTop: top + 24, paddingBottom: insets.bottom + 32, paddingHorizontal: 24, flexGrow: 1 }}
        bottomOffset={24}
      >
        <Image source={require('@/assets/images/emblem.png')} style={styles.emblem} resizeMode="contain" accessibilityLabel="JobCaptain emblem" />
        <Text style={[styles.brand, { color: colors.foreground }]}>JobCaptain AI</Text>
        {tagline && <Text style={[styles.tagline, { color: colors.foreground }]}>{tagline}</Text>}
        <View style={{ gap: 14, marginTop: 28 }}>{children}</View>
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string | null }) {
  const colors = useColors();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.mutedForeground }}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.mutedForeground}
        style={[
          styles.input,
          { backgroundColor: colors.card, borderColor: error ? colors.destructive : colors.border, color: colors.foreground },
        ]}
        {...props}
      />
      {error ? <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: colors.destructive }}>{error}</Text> : null}
    </View>
  );
}

export function Divider({ label }: { label: string }) {
  const colors = useColors();
  return (
    <View style={styles.divider}>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
      <Text style={{ fontFamily: fonts.medium, fontSize: 12, color: colors.mutedForeground }}>{label}</Text>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  emblem: { width: 96, height: 96, alignSelf: 'center' },
  brand: { fontFamily: fonts.display, fontSize: 32, textAlign: 'center', marginTop: 8, letterSpacing: -0.4 },
  tagline: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 30, textAlign: 'center', marginTop: 8 },
  input: { height: 54, borderRadius: 16, borderWidth: 1, paddingHorizontal: 16, fontFamily: fonts.regular, fontSize: 16 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 4 },
  line: { flex: 1, height: 1 },
});
