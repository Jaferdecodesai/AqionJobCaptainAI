/**
 * JobCaptain AI design tokens.
 *
 * Street-art brand on a near-black canvas: electric violet for primary
 * actions, acid lime for "done / sent / go" moments. The app is dark-only
 * (app.json sets userInterfaceStyle "dark"), so both schemes share one palette.
 */

const palette = {
  text: '#F4F2FA',
  tint: '#8B5CF6',

  background: '#0B0A10',
  foreground: '#F4F2FA',

  card: '#15131D',
  cardForeground: '#F4F2FA',
  elevated: '#1E1B2A',

  primary: '#8B5CF6',
  primaryForeground: '#FFFFFF',
  primaryDeep: '#4C1D95',

  secondary: '#221F30',
  secondaryForeground: '#E9E6F5',

  muted: '#1A1824',
  mutedForeground: '#8E8A9E',

  accent: '#C6FF3D',
  accentForeground: '#0B0A10',

  warning: '#FFB020',
  destructive: '#FF4D6D',
  destructiveForeground: '#FFFFFF',

  border: '#2A2638',
  input: '#2A2638',
};

const colors = {
  light: palette,
  dark: palette,
  radius: 18,
};

export const fonts = {
  display: 'SedgwickAveDisplay_400Regular',
  regular: 'SpaceGrotesk_400Regular',
  medium: 'SpaceGrotesk_500Medium',
  semibold: 'SpaceGrotesk_600SemiBold',
  bold: 'SpaceGrotesk_700Bold',
};

export default colors;
