import colors from '@/constants/colors';

/**
 * Returns the Aqion JobHunter AI design tokens. The app is dark-only
 * (app.json userInterfaceStyle "dark"), so one palette is used everywhere.
 */
export function useColors() {
  return { ...colors.dark, radius: colors.radius };
}
