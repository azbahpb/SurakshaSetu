import React, { useEffect, useState } from 'react';
import { Download, Smartphone, X, Check } from 'lucide-react';
import type { UserProfile } from '../types/suraksha';
import { PRESET_LOCATIONS } from '../services/surakshaData';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  onSaveProfile: (next: UserProfile) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  open,
  onClose,
  profile,
  onSaveProfile,
}) => {
  const [name, setName] = useState(profile.name);
  const [defaultCityId, setDefaultCityId] = useState(profile.defaultCityId);
  const [householdSize, setHouseholdSize] = useState(profile.householdSize);
  const [emergencyNote, setEmergencyNote] = useState(profile.emergencyNote);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    if (open) {
      setName(profile.name);
      setDefaultCityId(profile.defaultCityId);
      setHouseholdSize(profile.householdSize);
      setEmergencyNote(profile.emergencyNote);
      setSavedFeedback(false);
    }
  }, [open, profile]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      name: name.trim() || 'Citizen',
      defaultCityId,
      householdSize: householdSize.trim() || '1',
      emergencyNote: emergencyNote.trim(),
    });
    setSavedFeedback(true);
    window.setTimeout(() => {
      onClose();
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#291C3E]/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-elevated overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 id="profile-modal-title" className="font-display text-lg font-semibold text-[#3A2859]">
              Profile &amp; Preferences
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Saved locally on your device during Phase 1.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Close profile dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700 mb-1.5">
              Your name
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Aarav Sharma"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-[#0F172A] focus:border-[#7652BA] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-city" className="block text-xs font-medium text-slate-700 mb-1.5">
                Default city
              </label>
              <select
                id="profile-city"
                value={defaultCityId}
                onChange={(e) => setDefaultCityId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-[#0F172A] bg-white focus:border-[#7652BA] focus:outline-none"
              >
                {PRESET_LOCATIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="profile-household" className="block text-xs font-medium text-slate-700 mb-1.5">
                Household members
              </label>
              <input
                id="profile-household"
                type="number"
                min={1}
                max={20}
                value={householdSize}
                onChange={(e) => setHouseholdSize(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-[#0F172A] tabular-nums focus:border-[#7652BA] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-note" className="block text-xs font-medium text-slate-700 mb-1.5">
              Personal preparedness note (optional)
            </label>
            <textarea
              id="profile-note"
              rows={2}
              value={emergencyNote}
              onChange={(e) => setEmergencyNote(e.target.value)}
              placeholder="Nearest landmark, family meeting spot, or medical reminder..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-[#0F172A] resize-none focus:border-[#7652BA] focus:outline-none"
            />
          </div>

          {!isInstalled && (isInstallable || isIOS) && (
            <div className="pt-2">
              {isInstallable ? (
                <button
                  type="button"
                  onClick={() => {
                    void install();
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#7652BA]/25 bg-[#F3EEFC] text-[#7652BA] text-xs font-semibold hover:bg-[#EBE2FA] transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Install SurakshaSetu on this device
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowIOSGuide((v) => !v)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-xs font-medium hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <Smartphone className="w-4 h-4" />
                  How to add to Home Screen (iOS)
                </button>
              )}
              {showIOSGuide && (
                <p className="mt-2 text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-200">
                  Open Safari&rsquo;s Share menu and choose &ldquo;Add to Home Screen&rdquo; to launch SurakshaSetu like an app.
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#7652BA] text-white text-sm font-semibold hover:bg-[#6340A3] transition-colors cursor-pointer"
            >
              {savedFeedback ? (
                <>
                  <Check className="w-4 h-4" /> Saved
                </>
              ) : (
                'Save changes'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
