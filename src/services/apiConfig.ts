/**
 * Shared backend API base URL resolver.
 * - On the web app (same origin): VITE_API_BASE_URL is empty, so requests use relative `/api/...`.
 * - Inside the packaged Android APK (Capacitor): set VITE_API_BASE_URL to your deployed HTTPS
 *   SurakshaSetu backend origin (for example: https://your-surakshasetu-host.run.app) before
 *   building and syncing the Android project so both web and Android share the exact same backend.
 */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalizedPath}` : normalizedPath;
}
