import React, { useEffect } from 'react';
import { PhoneCall, X, ArrowRight } from 'lucide-react';
import type { AppPage, EmergencyContact } from '../types/suraksha';

interface EmergencySheetProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (page: AppPage) => void;
  emergencyContacts?: EmergencyContact[];
}

export const EmergencySheet: React.FC<EmergencySheetProps> = ({
  open,
  onClose,
  onNavigate,
  emergencyContacts = [],
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071229]/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-sheet-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-elevated overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-[#FEF2F2] border-b border-[#FECACA] flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-[#991B1B]">
            <PhoneCall className="w-5 h-5" />
            <h2 id="emergency-sheet-title" className="font-display text-lg font-bold">
              Immediate Emergency Help
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
            aria-label="Close emergency dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            If you or someone nearby is in immediate danger, please call local emergency services
            directly right away.
          </p>

          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'National Emergency', num: '112' },
              { label: 'Ambulance', num: '108' },
              { label: 'Fire & Rescue', num: '101' },
              { label: 'Disaster Helpline', num: '1078' },
            ].map((item) => (
              <a
                key={item.num}
                href={`tel:${item.num}`}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] hover:bg-[#FEF2F2] hover:border-[#FECACA] px-4 py-3 transition-colors"
              >
                <p className="text-[11px] text-slate-500">{item.label}</p>
                <p className="font-mono text-xl font-bold text-[#B91C1C] tabular-nums mt-0.5">
                  {item.num}
                </p>
              </a>
            ))}
          </div>

          {emergencyContacts.length > 0 && (
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-500">Your saved contacts</p>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {emergencyContacts.map((c) => (
                  <a
                    key={c.id}
                    href={`tel:${c.phone}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2 hover:bg-[#F0FDFA] text-xs"
                  >
                    <span className="font-semibold text-[#0B1B3B]">
                      {c.name} <span className="font-normal text-slate-500">· {c.relationship}</span>
                    </span>
                    <span className="font-mono font-semibold text-[#0F766E] tabular-nums">
                      {c.phone}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('emergency-help');
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#0B1B3B] text-white text-sm font-semibold hover:bg-[#132954] transition-colors cursor-pointer"
            >
              Open SOS &amp; Emergency Assistant
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
