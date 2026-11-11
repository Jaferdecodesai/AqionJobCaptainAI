import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { fonts } from '@/constants/colors';

type FeatherName = React.ComponentProps<typeof Feather>['name'];

/** Top padding for screens without a native header (web gets a fixed 67px). */
export function useTopInset(): number {
  const insets = useSafeAreaInsets();
  return Platform.OS === 'web' ? 67 : insets.top;
}

/** Bottom padding for scroll content above the tab bar. */
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  return Platform.OS === 'web' ? 84 + 24 : insets.bottom + 90;
}

export function tap(style: 'light' | 'medium' | 'success' = 'light') {
  if (Platform.OS === 'web') return;
  if (style === 'success') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  else void Haptics.impactAsync(style === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
}

export function Display({ children, style, size = 34 }: { children: React.ReactNode; style?: StyleProp<TextStyle>; size?: number }) {
  const colors = useColors();
  return (
    <Text style={[{ fontFamily: fonts.display, fontSize: size, color: colors.foreground, lineHeight: size * 1.15 }, style]}>
      {children}
    </Text>
  );
}

export function T({
  children,
  style,
  weight = 'regular',
  size = 15,
  color,
  numberOfLines,
}: {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  size?: number;
  color?: string;
  numberOfLines?: number;
}) {
  const colors = useColors();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ fontFamily: fonts[weight], fontSize: size, color: color ?? colors.foreground, lineHeight: size * 1.4 }, style]}
    >
      {children}
    </Text>
  );
}

export function Card({ children, style, onPress, testID }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; testID?: string }) {
  const colors = useColors();
  const base = [styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      testID={testID}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [base, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}
    >
      {children}
    </Pressable>
  );
}

export function Button({
  label,
  icon,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  style,
  testID,
  small,
}: {
  label?: string;
  icon?: FeatherName;
  onPress: () => void;
  variant?: 'primary' | 'accent' | 'ghost' | 'danger' | 'outline';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  small?: boolean;
}) {
  const colors = useColors();
  const bg = {
    primary: colors.primary,
    accent: colors.accent,
    ghost: colors.secondary,
    danger: colors.destructive,
    outline: colors.card,
  }[variant];
  const fg = {
    primary: colors.primaryForeground,
    accent: colors.accentForeground,
    ghost: colors.secondaryForeground,
    danger: colors.destructiveForeground,
    outline: colors.foreground,
  }[variant];
  const off = disabled || loading;
  return (
    <Pressable
      testID={testID}
      disabled={off}
      onPress={() => {
        tap(variant === 'accent' ? 'medium' : 'light');
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        {
          backgroundColor: bg,
          borderColor: variant === 'outline' ? colors.input : bg,
          opacity: off ? 0.45 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Feather name={icon} size={small ? 15 : 18} color={fg} />}
          {label && (
            <Text style={{ fontFamily: fonts.semibold, fontSize: small ? 14 : 16, color: fg }}>{label}</Text>
          )}
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, onPress, testID, tint, bg }: { icon: FeatherName; onPress: () => void; testID?: string; tint?: string; bg?: string }) {
  const colors = useColors();
  return (
    <Pressable
      testID={testID}
      hitSlop={8}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.iconBtn, { backgroundColor: bg ?? colors.secondary, opacity: pressed ? 0.7 : 1 }]}
    >
      <Feather name={icon} size={19} color={tint ?? colors.foreground} />
    </Pressable>
  );
}

export function Chip({ label, tone = 'neutral', icon }: { label: string; tone?: 'neutral' | 'lime' | 'violet' | 'warn' | 'danger'; icon?: FeatherName }) {
  const colors = useColors();
  const map = {
    neutral: [colors.secondary, colors.secondaryForeground],
    lime: [colors.accentSoft, '#007A49'],
    violet: [colors.primarySoft, colors.primaryDeep],
    warn: [colors.warningSoft, '#9B4600'],
    danger: [colors.destructiveSoft, colors.destructive],
  }[tone];
  return (
    <View style={[styles.chip, { backgroundColor: map[0] }]}>
      {icon && <Feather name={icon} size={12} color={map[1]} />}
      <Text style={{ fontFamily: fonts.medium, fontSize: 12, color: map[1] }} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function ScoreBadge({ score, size = 54 }: { score: number; size?: number }) {
  const colors = useColors();
  const tone = score >= 75 ? colors.accent : score >= 60 ? colors.primary : colors.mutedForeground;
  return (
    <View style={[styles.score, { width: size, height: size, borderRadius: size / 2, borderColor: tone }]}>
      <Text style={{ fontFamily: fonts.bold, fontSize: size * 0.34, color: tone }}>{score}</Text>
    </View>
  );
}

export function CompanyAvatar({ name, size = 44 }: { name: string | null | undefined; size?: number }) {
  const letter = (name ?? '?').trim().charAt(0).toUpperCase() || '?';
  return (
    <LinearGradient
      colors={['#E6E8FF', '#D4D0FF']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ width: size, height: size, borderRadius: size * 0.3, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={{ fontFamily: fonts.semibold, fontSize: size * 0.44, color: '#331C74' }}>{letter}</Text>
    </LinearGradient>
  );
}

export function Stat({ value, label, accent, inverse }: { value: number | string; label: string; accent?: boolean; inverse?: boolean }) {
  const colors = useColors();
  const valueColor = inverse ? '#FFFFFF' : accent ? colors.accent : colors.foreground;
  return (
    <View style={styles.stat}>
      <Text style={{ fontFamily: fonts.bold, fontSize: 26, color: valueColor }}>{value}</Text>
      <Text style={{ fontFamily: fonts.medium, fontSize: 12, color: inverse ? 'rgba(255,255,255,0.75)' : colors.mutedForeground }}>{label}</Text>
    </View>
  );
}

export function SectionLabel({ children, action, onAction }: { children: React.ReactNode; action?: string; onAction?: () => void }) {
  const colors = useColors();
  return (
    <View style={styles.sectionRow}>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.mutedForeground, letterSpacing: 0.6, textTransform: 'uppercase' }}>
        {children}
      </Text>
      {action && onAction && (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.primary }}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function EmptyState({ icon, title, body }: { icon: FeatherName; title: string; body?: string }) {
  const colors = useColors();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.primarySoft }]}>
        <Feather name={icon} size={26} color={colors.primary} />
      </View>
      <T weight="semibold" size={17} style={{ textAlign: 'center' }}>
        {title}
      </T>
      {body && (
        <T size={14} color={colors.mutedForeground} style={{ textAlign: 'center', maxWidth: 300 }}>
          {body}
        </T>
      )}
    </View>
  );
}

export function Banner({ text, tone = 'danger' }: { text: string; tone?: 'danger' | 'lime' | 'warn' }) {
  const colors = useColors();
  const c = tone === 'danger' ? colors.destructive : tone === 'lime' ? colors.accent : colors.warning;
  return (
    <View style={[styles.banner, { borderColor: c, backgroundColor: colors.card }]}>
      <Feather name={tone === 'lime' ? 'check-circle' : 'alert-circle'} size={16} color={c} />
      <T size={14} style={{ flex: 1 }}>
        {text}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, padding: 16, shadowColor: '#18181A', shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
  },
  buttonSmall: { height: 40, paddingHorizontal: 14, borderRadius: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, alignSelf: 'flex-start' },
  score: { borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  stat: { flex: 1, gap: 2 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 28, marginBottom: 12 },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 48, paddingHorizontal: 24 },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  banner: { flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: 1 },
});
