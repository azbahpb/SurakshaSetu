import React from 'react';
import { MapPin, ShieldCheck, PhoneCall, Wind } from 'lucide-react';
import type { AirQualityData, AppPage, HazardReport, UserLocation, WeatherData } from '../types/suraksha';
import { getAqiTone } from '../services/surakshaData';
import { WeatherIcon } from './WeatherIcon';

interface HeroPhoneMockupProps {
  location: UserLocation;
  weather: WeatherData | null;
  airQuality: AirQualityData | null;
  nearestHazard: HazardReport | null;
  onNavigate: (page: AppPage) => void;
  onMarkSafe: () => void;
}

export const HeroPhoneMockup: React.FC<HeroPhoneMockupProps> = ({
  location,
  weather,
  airQuality,
  nearestHazard,
  onNavigate,
  onMarkSafe,
}) => {
  const aqiTone = getAqiTone(airQuality?.aqi ?? 95);

  return (
    <div className="relative flex justify-center lg:justify-end items-center py-6 lg:py-2 select-none">
      {/* Subtle soft atmospheric glow behind device */}
      <div
        className="absolute w-[340px] h-[340px] sm:w-[430px] sm:h-[430px] rounded-full bg-gradient-to-tr from-[#1D4ED8]/18 via-[#14B8A6]/18 to-transparent blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Realistic smartphone chassis */}
      <div className="phone-float relative w-[292px] sm:w-[318px] rounded-[46px] bg-gradient-to-b from-[#1E293B] via-[#0B1B3B] to-[#071229] p-[11px] shadow-device">
        {/* Side hardware buttons */}
        <div className="absolute -left-[3px] top-28 w-[3px] h-9 rounded-l bg-slate-600/80" aria-hidden="true" />
        <div className="absolute -left-[3px] top-42 w-[3px] h-12 rounded-l bg-slate-600/80" aria-hidden="true" />
        <div className="absolute -right-[3px] top-36 w-[3px] h-14 rounded-r bg-slate-600/80" aria-hidden="true" />

        {/* Screen surface */}
        <div className="relative rounded-[36px] bg-[#F8FAFC] overflow-hidden flex flex-col">
          {/* Top status bar & Dynamic Island */}
          <div className="bg-[#0B1B3B] text-white px-5 pt-3 pb-3.5">
            <div className="flex items-center justify-between text-[10px] font-medium opacity-90 mb-2">
              <span className="tabular-nums">9:41</span>
              <div className="w-[74px] h-[19px] rounded-full bg-black/85 flex items-center justify-end pr-2">
                <span className="w-2 h-2 rounded-full bg-[#1E3A8A]" />
              </div>
              <span>5G</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] text-[#5EEAD4] font-medium tracking-wide">
                  SurakshaSetu Mobile
                </p>
                <p className="text-[13px] font-semibold truncate flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3 text-[#5EEAD4] shrink-0" />
                  <span className="truncate">{location.name}</span>
                </p>
              </div>
              <div className="flex items-center gap-1.5 bg-white/10 rounded-lg px-2 py-1 shrink-0">
                <WeatherIcon code={weather?.weatherCode ?? 2} className="w-3.5 h-3.5 text-[#5EEAD4]" />
                <span className="font-mono text-[12px] font-semibold tabular-nums">
                  {weather ? `${weather.temperatureC}°` : '28°'}
                </span>
              </div>
            </div>
          </div>

          {/* Miniature City Risk Map inside phone */}
          <div className="relative h-[228px] bg-[#E8EFF6] overflow-hidden">
            <svg viewBox="0 0 300 228" className="w-full h-full" role="img" aria-label="Miniature city risk map preview">
              {/* Soft city blocks */}
              <rect width="300" height="228" fill="#E9F0F7" />
              <path d="M0 155 Q90 120 165 150 T300 122 L300 185 Q210 198 140 175 T0 192 Z" fill="#C7E0F4" />
              {/* Park green patch */}
              <rect x="26" y="34" width="66" height="44" rx="10" fill="#D5EBDD" />
              <rect x="208" y="28" width="64" height="36" rx="10" fill="#D5EBDD" />
              {/* Arterial roads */}
              <g stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" fill="none">
                <path d="M-10 88 L310 74" />
                <path d="M98 -10 L114 238" />
                <path d="M214 -10 L192 238" />
                <path d="M-10 144 Q145 110 310 142" />
              </g>
              <g stroke="#CBD5E1" strokeWidth="1" fill="none" strokeDasharray="3 3">
                <path d="M-10 46 L310 42" />
                <path d="M52 -10 L62 238" />
              </g>

              {/* High risk zone */}
              <circle cx="88" cy="84" r="34" fill="#DC2626" fillOpacity="0.14" stroke="#DC2626" strokeWidth="1.2" strokeDasharray="3 2" />
              <circle cx="88" cy="84" r="7" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2.5" />

              {/* Moderate risk zone */}
              <circle cx="222" cy="112" r="28" fill="#D97706" fillOpacity="0.15" stroke="#D97706" strokeWidth="1.2" />
              <circle cx="222" cy="112" r="6" fill="#D97706" stroke="#FFFFFF" strokeWidth="2.2" />

              {/* Low risk safe zone */}
              <circle cx="238" cy="46" r="18" fill="#16A34A" fillOpacity="0.16" />
              <circle cx="238" cy="46" r="5" fill="#16A34A" stroke="#FFFFFF" strokeWidth="2" />

              {/* User location ("YOU ARE HERE") */}
              <circle cx="152" cy="126" r="17" fill="#2563EB" fillOpacity="0.16" />
              <circle cx="152" cy="126" r="6.5" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="2.5" />
            </svg>

            {/* Map overlay labels */}
            <button
              type="button"
              onClick={() => onNavigate('risk-map')}
              className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-md shadow-sm border border-[#FECACA] text-[9px] font-bold tracking-wide text-[#B91C1C] cursor-pointer hover:bg-[#FEF2F2] transition-colors"
            >
              HIGH RISK AREAS
            </button>

            <div className="absolute top-[134px] left-1/2 -translate-x-1/2 bg-[#0B1B3B] text-white text-[8px] font-semibold tracking-wider px-2 py-0.5 rounded shadow-sm whitespace-nowrap">
              YOU ARE HERE
            </div>

            <button
              type="button"
              onClick={() => onNavigate('risk-map')}
              className="absolute bottom-2.5 right-2.5 bg-white/95 text-[#0B1B3B] text-[10px] font-semibold px-2.5 py-1 rounded-lg border border-slate-200 shadow-sm hover:bg-slate-50 cursor-pointer"
            >
              Open map →
            </button>
          </div>

          {/* Lower dashboard indicators inside phone */}
          <div className="p-3.5 space-y-2.5 bg-[#F8FAFC]">
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white rounded-xl border border-slate-200/80 p-2.5">
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span>Air Quality</span>
                  <Wind className="w-3 h-3 text-slate-400" />
                </div>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="font-mono text-base font-bold text-[#0B1B3B] tabular-nums">
                    {airQuality ? airQuality.aqi : 95}
                  </span>
                  <span className="text-[10px] font-semibold" style={{ color: aqiTone.hex }}>
                    {aqiTone.label}
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200/80 p-2.5">
                <div className="text-[10px] text-slate-500">Demo Alert</div>
                <p className="text-[11px] font-semibold text-[#B91C1C] mt-1 truncate">
                  {nearestHazard ? `${nearestHazard.distanceKm} km away` : '2.4 km away'}
                </p>
                <p className="text-[9px] text-slate-500 truncate">
                  {nearestHazard ? nearestHazard.shortLabel : 'Waterlogging reported'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onMarkSafe}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#0F766E] text-white text-[11px] font-semibold hover:bg-[#0D9488] transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                I&rsquo;m Safe
              </button>
              <button
                type="button"
                onClick={() => onNavigate('emergency-help')}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white border border-slate-200 text-[#0B1B3B] text-[11px] font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <PhoneCall className="w-3.5 h-3.5 text-[#DC2626]" />
                Emergency
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
