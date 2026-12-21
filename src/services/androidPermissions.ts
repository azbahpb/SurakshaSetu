/**
 * On-demand permission helpers for web and Capacitor Android.
 * Permissions are strictly requested ONLY when the user taps a feature that requires them:
 * - Location: when tapping "Detect GPS"
 * - Microphone: when tapping the voice assistant microphone button
 * - Notifications: when enabling condition alerts in preferences
 */

export type PermissionOutcome = 'granted' | 'denied' | 'unsupported';

export async function requestNotificationPermission(): Promise<PermissionOutcome> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  if (Notification.permission === 'denied') {
    return 'denied';
  }
  try {
    const result = await Notification.requestPermission();
    return result === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'unsupported';
  }
}

export async function queryPermissionState(
  name: 'geolocation' | 'microphone' | 'notifications'
): Promise<PermissionState | 'unsupported'> {
  if (typeof navigator === 'undefined' || !('permissions' in navigator)) {
    return 'unsupported';
  }
  try {
    const status = await navigator.permissions.query({
      name: name as PermissionName,
    });
    return status.state;
  } catch {
    return 'unsupported';
  }
}
