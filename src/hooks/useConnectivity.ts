import { useEffect, useState } from 'react';
import type { ConnectivityMode } from '../types/suraksha';
import { loadManualLowInternet, saveManualLowInternet } from '../services/phase2Storage';

interface NetworkInformationLike {
  effectiveType?: string;
  downlink?: number;
  saveData?: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

function detectWeakNetwork(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as unknown as { connection?: NetworkInformationLike }).connection;
  if (!conn) return false;
  if (conn.saveData) return true;
  if (conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g') return true;
  if (typeof conn.downlink === 'number' && conn.downlink > 0 && conn.downlink < 0.7) return true;
  return false;
}

export function useConnectivity() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [autoLowBandwidth, setAutoLowBandwidth] = useState<boolean>(() => detectWeakNetwork());
  const [manualLowInternet, setManualLowInternet] = useState<boolean>(() =>
    loadManualLowInternet()
  );

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      setAutoLowBandwidth(detectWeakNetwork());
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const conn = (navigator as unknown as { connection?: NetworkInformationLike }).connection;
    const onConnChange = () => setAutoLowBandwidth(detectWeakNetwork());
    conn?.addEventListener?.('change', onConnChange);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      conn?.removeEventListener?.('change', onConnChange);
    };
  }, []);

  const toggleManualLowInternet = () => {
    setManualLowInternet((prev) => {
      const next = !prev;
      saveManualLowInternet(next);
      return next;
    });
  };

  let mode: ConnectivityMode = 'online';
  if (!isOnline) {
    mode = 'offline';
  } else if (manualLowInternet || autoLowBandwidth) {
    mode = 'low';
  }

  return {
    mode,
    isOnline,
    isLowInternet: mode === 'low',
    isOffline: mode === 'offline',
    manualLowInternet,
    autoLowBandwidth,
    toggleManualLowInternet,
  };
}
