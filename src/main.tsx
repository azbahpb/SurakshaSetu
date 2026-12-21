import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Tier 1 Google Maps Platform quota & auth failure listener
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};
const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

// In dev, clear any stale service workers so cached index.html never drops the React Refresh preamble.
// In production web builds, register the Workbox service worker (skip inside native Capacitor WebView).
if ('serviceWorker' in navigator) {
  if (import.meta.env.DEV) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => Promise.all(registrations.map((reg) => reg.unregister())))
      .catch(() => {
        // Optional cleanup
      });
    if ('caches' in window) {
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
        .catch(() => {
          // Optional cleanup
        });
    }
  } else if (!Capacitor.isNativePlatform()) {
    try {
      registerSW({
        immediate: false,
        onRegisterError() {
          // Optional in sandboxed preview environments
        },
      });
    } catch {
      // Ignore registration errors inside restricted sandboxes
    }
  }
}

createRoot(document.getElementById('root')!).render(<App />);

// Dismiss native Android splash screen once React has mounted
if (Capacitor.isNativePlatform()) {
  window.requestAnimationFrame(() => {
    void SplashScreen.hide({ fadeOutDuration: 260 }).catch(() => {
      // Non-fatal
    });
  });
}
