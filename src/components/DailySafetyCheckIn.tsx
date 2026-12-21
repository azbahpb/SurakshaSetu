import React, { useMemo } from 'react';
import { Bell, Droplets, ShieldCheck, Sun, Wind, Info } from 'lucide-react';
import type {
  AirQualityData,
  CheckInPreference,
  HazardReport,
  UserLocation,
  WeatherData,
} from '../types/suraksha';
import { buildDailySafetyCheckIn } from '../services/smsAlertService';

interface DailySafetyCheckInProps {
  location: UserLocation;
  weather: WeatherData | null;
  airQuality: AirQualityData | null;
  hazards: HazardReport[];
  prefs: CheckInPreference;
  onChangePrefs: (next: CheckInPreference) => void;
}

export const DailySafetyCheckIn: React.FC<DailySafetyCheckInProps> = ({
  location,
  weather,
  airQuality,
  hazards,
  prefs,
  onChangePrefs,
}) => {
  const items = useMemo(
    () => buildDailySafetyCheckIn(location, weather, airQuality, hazards),
    [location, weather, airQuality, hazards]
  );

  const getIcon = (category: string) => {
    if (category === 'Heatwave' || category === 'Conditions') return Sun;
    if (category === 'Air Quality') return Wind;
    if (category === 'Rainfall' || category === 'Drought') return Droplets;
    return ShieldCheck;
  };

  return (
    <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-16">
      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-elevated p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <p className="text-xs font-semibold text-[#0F766E]">Morning Safety Summary</p>
            <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-[#0B1B3B] mt-1">
              Your Daily Safety Check-In
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Practical everyday environmental precautions for {location.name}, based on available
              weather, air quality, and local condition notes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 shrink-0">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.morningSummary}
                onChange={(e) => onChangePrefs({ ...prefs, morningSummary: e.target.checked })}
                className="w-4 h-4 accent-[#1D4ED8]"
              />
              <span>Daily summary</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.inWebsiteAlerts}
                onChange={(e) => onChangePrefs({ ...prefs, inWebsiteAlerts: e.target.checked })}
                className="w-4 h-4 accent-[#1D4ED8]"
              />
              <Bell className="w-3.5 h-3.5 text-slate-400" />
              <span>Condition alerts</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => {
            const Icon = getIcon(item.category);
            const toneClass =
              item.tone === 'high'
                ? 'text-[#B91C1C] bg-[#FEF2F2]'
                : item.tone === 'caution'
                ? 'text-[#B45309] bg-[#FFFBEB]'
                : 'text-[#0F766E] bg-[#F0FDFA]';

            return (
              <div
                key={item.id}
                className="rounded-2xl bg-[#F8FAFC] border border-slate-200/80 p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${toneClass}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {item.sourceLabel}
                    </span>
                  </div>
                  <h3 className="font-display text-[15px] font-semibold text-[#0B1B3B] leading-snug">
                    {item.headline}
                  </h3>
                  <p className="text-[13px] text-slate-600 leading-relaxed">{item.guidance}</p>
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-slate-500 flex items-start gap-2 leading-relaxed">
          <Info className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
          <span>
            This check-in offers general everyday precautions from available data—it does not make
            medical claims or unsupported emergency predictions.
          </span>
        </p>
      </div>
    </section>
  );
};
