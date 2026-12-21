import React, { useState } from 'react';
import { Download, Smartphone, X, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Suppress install UI when already running as an installed standalone app
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        return;
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          void handleClick();
        }}
        className={
          compact
            ? 'inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full border border-[#7652BA]/30 bg-[#F3EEFC] text-[#3A2859] text-xs font-semibold hover:bg-[#EBE2FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#7652BA] text-white text-sm font-semibold hover:bg-[#6340A3] transition-colors cursor-pointer'
        }
        aria-label="Install SurakshaSetu app"
      >
        {isInstallable ? (
          <Download className="w-3.5 h-3.5 text-[#7652BA] shrink-0" style={compact ? undefined : { color: '#FFFFFF' }} />
        ) : (
          <Smartphone className="w-3.5 h-3.5 text-[#7652BA] shrink-0" style={compact ? undefined : { color: '#FFFFFF' }} />
        )}
        <span>{compact ? 'Install' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#291C3E]/55 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-[#E7CFE0] shadow-elevated overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E7CFE0]/70 bg-[#FDF2F6]">
              <div>
                <h2 id="install-guide-title" className="font-display text-base font-bold text-[#3A2859]">
                  Install SurakshaSetu
                </h2>
                <p className="text-xs text-[#7F416F] mt-0.5">
                  Use it like a mobile app with offline access
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-white cursor-pointer"
                aria-label="Close install instructions"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-700 leading-relaxed">
              {isIOS ? (
                <div className="rounded-xl bg-[#FDF0F7] border border-[#EBC4DC] p-3.5 space-y-1.5">
                  <p className="font-semibold text-[#3A2859]">iPhone / iPad (Safari)</p>
                  <p>1. Tap the <strong>Share</strong> button in Safari&rsquo;s toolbar.</p>
                  <p>2. Scroll down and tap <strong>Add to Home Screen</strong>.</p>
                  <p>3. Tap <strong>Add</strong> to launch SurakshaSetu full-screen.</p>
                </div>
              ) : (
                <div className="rounded-xl bg-[#F3EEFC] border border-[#DED1F6] p-3.5 space-y-1.5">
                  <p className="font-semibold text-[#3A2859]">Android (Chrome / Edge)</p>
                  <p>1. Open the browser menu (<strong>⋮</strong>) in the top-right corner.</p>
                  <p>2. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
                  <p>3. Confirm to place the SurakshaSetu icon on your home screen.</p>
                </div>
              )}

              <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] p-3.5 space-y-1 text-[#92400E]">
                <p className="font-semibold">Android APK (Android Studio)</p>
                <p>
                  This project includes Capacitor Android configuration and build steps in{' '}
                  <code className="font-mono text-[11px] bg-white/70 px-1 py-0.5 rounded">ANDROID_SETUP.md</code>.
                  An APK has not been compiled here; build it locally in Android Studio after syncing.
                </p>
              </div>

              <div className="flex items-start gap-2 text-[11px] text-slate-500">
                <CheckCircle2 className="w-4 h-4 text-[#7F416F] shrink-0 mt-0.5" />
                <span>
                  Location, microphone, and notification permissions are requested only when you tap a feature that needs them.
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 rounded-xl bg-[#3A2859] text-white text-xs font-semibold hover:bg-[#4D3673] transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
