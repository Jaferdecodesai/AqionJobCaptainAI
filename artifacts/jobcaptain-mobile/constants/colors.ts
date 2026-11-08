/**
 * JobCaptain AI design tokens.
 *
 * Professional ink canvas. Violet is the action color. Lime is reserved for
 * saved, sent, and confirmed states. The app stays dark.
 */

const palette = {
  text: '#F6F4EF',
  tint: '#7C5CFF',

  background: '#101014',
  foreground: '#F6F4EF',

  card: '#1A1A21',
  cardForeground: '#F6F4EF',
  elevated: '#24242E',

  primary: '#7C5CFF',
  primaryForeground: '#FFFFFF',
  primaryDeep: '#3C2A86',

  secondary: '#24242E',
  secondaryForeground: '#E7E4F2',

  muted: '#16161C',
  mutedForeground: '#A7A3B0',

  accent: '#D6F25C',
  accentForeground: '#16180C',

  warning: '#E7B008',
  destructive: '#E25B6A',
  destructiveForeground: '#FFFFFF',

  border: '#32323C',
  input: '#32323C',
};

const colors = {
  light: palette,
  dark: palette,
  radius: 18,
};

export const fonts = {
  display: 'SpaceGrotesk_600SemiBold',
  regular: 'SpaceGrotesk_400Regular',
  medium: 'SpaceGrotesk_500Medium',
  semibold: 'SpaceGrotesk_600SemiBold',
  bold: 'SpaceGrotesk_700Bold',
};

export default colors;
