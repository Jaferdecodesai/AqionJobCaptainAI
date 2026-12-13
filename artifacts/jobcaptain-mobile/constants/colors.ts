/**
 * Aqion JobHunter AI design tokens.
 *
 * Light, professional canvas shared with the website: warm beige paper,
 * white cards, ink text, and the brand purple #673DE6 as the action color.
 * Green is reserved for saved, sent, and confirmed states.
 */

const palette = {
  text: '#18181A',
  tint: '#673DE6',

  background: '#F7F3EC',
  foreground: '#18181A',

  card: '#FFFFFF',
  cardForeground: '#18181A',
  elevated: '#FFFFFF',

  primary: '#673DE6',
  primaryForeground: '#FFFFFF',
  primaryDeep: '#331C74',
  primarySoft: '#E6E8FF',

  secondary: '#EFEBE3',
  secondaryForeground: '#36363B',

  muted: '#F5F5F6',
  mutedForeground: '#58585E',

  accent: '#009E5B',
  accentForeground: '#FFFFFF',
  accentSoft: '#DCF8E3',

  warning: '#C46C00',
  warningSoft: '#FFEEC8',
  destructive: '#E73A47',
  destructiveSoft: '#FFF4F3',
  destructiveForeground: '#FFFFFF',

  border: '#DEDEE2',
  input: '#C6C6CC',
};

const colors = {
  light: palette,
  dark: palette,
  radius: 16,
};

export const fonts = {
  display: 'DMSans_500Medium',
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semibold: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
  mono: 'DMMono_400Regular',
  monoMedium: 'DMMono_500Medium',
};

export default colors;
