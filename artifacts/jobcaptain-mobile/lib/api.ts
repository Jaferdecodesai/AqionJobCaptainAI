import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';

export const apiOrigin = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;

/** Server errors come back as { error: string }; surface that text. */
export function errorMessage(err: unknown, fallback = 'Something went wrong. Try again.'): string {
  if (err && typeof err === 'object') {
    const data = (err as { data?: unknown }).data;
    if (data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string') {
      return (data as { error: string }).error;
    }
  }
  return fallback;
}

/** Downloads the tailored CV PDF for an email into the app's private cache
 * (never shared storage) and returns its local URI. */
export async function downloadCvPdf(emailId: number, fileName: string, token: string | null): Promise<string> {
  const url = `${apiOrigin}/api/emails/${emailId}/cv.pdf`;
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  if (Platform.OS === 'web') {
    const res = await fetch(url, { headers, credentials: 'include' });
    if (!res.ok) throw new Error('Could not load the CV.');
    return URL.createObjectURL(await res.blob());
  }
  const target = new File(Paths.cache, fileName);
  if (target.exists) target.delete();
  const file = await File.downloadFileAsync(url, target, { headers, idempotent: true });
  return file.uri;
}

/** Hides most of an address for screenshots: "hr@acme.com" -> "h•••@acme.com". */
export function maskEmail(email: string): string {
  const [user, domain] = email.split('@');
  if (!domain) return '•••';
  return `${user.slice(0, 1)}•••@${domain}`;
}

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return '';
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 604800) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
