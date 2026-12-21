import React, { useState } from 'react';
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
  const [tilt, setTilt] = useState<{ rx: number; ry: number } | null>(null);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 12).toFixed(2)),
      ry: Number((px * 16 - 4).toFixed(2)),
    });
  };

  const handleMouseLeave = () => setTilt(null);

  return (
    <div
      className="scene-3d relative flex flex-col justify-center lg:justify-end items-center py-6 lg:py-2 select-none"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Subtle soft atmospheric lavender & pink glow behind device */}
      <div
        className="absolute w-[340px] h-[340px] sm:w-[440px] sm:h-[440px] rounded-full bg-gradient-to-tr from-[#7652BA]/22 via-[#F4CBE0]/45 to-transparent blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Sculptural 3D floor pedestal shadow */}
      <div
        className="hidden sm:block absolute bottom-0 w-[260px] h-7 rounded-[100%] bg-[#3A2859]/22 blur-xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Realistic 3D smartphone chassis */}
      <div
        className={`${
          tilt ? '' : 'phone-float'
        } preserve-3d relative w-[292px] sm:w-[318px] rounded-[46px] bg-gradient-to-b from-[#4F3878] via-[#3A2859] to-[#291C3E] p-[11px] shadow-device transition-transform duration-200 ease-out`}
        style={
          tilt
            ? { transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-6px)` }
            : undefined
        }
      >
        {/* Subtle 3D outer metallic bevel */}
        <div
          className="pointer-events-none absolute inset-[2px] rounded-[44px] border border-white/18"
          aria-hidden="true"
        />

        {/* Side hardware buttons */}
        <div className="absolute -left-[4px] top-28 w-[4px] h-9 rounded-l bg-[#6340A3]/90 shadow-sm" aria-hidden="true" />
        <div className="absolute -left-[4px] top-42 w-[4px] h-12 rounded-l bg-[#6340A3]/90 shadow-sm" aria-hidden="true" />
        <div className="absolute -right-[4px] top-36 w-[4px] h-14 rounded-r bg-[#6340A3]/90 shadow-sm" aria-hidden="true" />

        {/* Screen surface */}
        <div className="relative rounded-[36px] bg-[#F7EBF3] overflow-hidden flex flex-col shadow-[inset_0_0_0_1px_rgba(255,255,255,0.4)]">
          {/* Soft diagonal 3D glass sheen reflection */}
          <div
            className="pointer-events-none absolute inset-0 z-20 bg-[linear-gradient(125deg,rgba(255,255,255,0.22)_0%,rgba(255,255,255,0.04)_28%,transparent_48%)]"
            aria-hidden="true"
          />

          {/* Top status bar & Dynamic Island */}
          <div className="bg-gradient-to-b from-[#4A3470] to-[#3A2859] text-white px-5 pt-3 pb-3.5">
            <div className="flex items-center justify-between text-[10px] font-medium opacity-90 mb-2">
              <span className="tabular-nums">9:41</span>
              <div className="w-[74px] h-[19px] rounded-full bg-black/85 flex items-center justify-end pr-2 shadow-inner">
                <span className="w-2 h-2 rounded-full bg-[#573691]" />
              </div>
              <span>5G</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] text-[#F4CBE0] font-medium tracking-wide">
                  SurakshaSetu Mobile
                </p>
                <p className="text-[13px] font-semibold truncate flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3 text-[#F4CBE0] shrink-0" />
                  <span className="truncate">{location.name}</span>
                </p>
              </div>
              <div className="flex items-center gap-1.5 bg-white/14 border border-white/15 rounded-lg px-2 py-1 shrink-0 shadow-sm">
                <WeatherIcon code={weather?.weatherCode ?? 2} className="w-3.5 h-3.5 text-[#F4CBE0]" />
                <span className="font-mono text-[12px] font-semibold tabular-nums">
                  {weather ? `${weather.temperatureC}°` : '28°'}
                </span>
              </div>
            </div>
          </div>

          {/* Miniature City Risk Map inside phone */}
          <div className="relative h-[228px] bg-[#F4EEF9] overflow-hidden">
            <svg viewBox="0 0 300 228" className="w-full h-full" role="img" aria-label="Miniature city risk map preview">
              {/* Soft city blocks */}
              <rect width="300" height="228" fill="#F5EFFA" />
              <path d="M0 155 Q90 120 165 150 T300 122 L300 185 Q210 198 140 175 T0 192 Z" fill="#E3D8F7" />
              {/* Park patch */}
              <rect x="26" y="34" width="66" height="44" rx="10" fill="#F6E2EE" />
              <rect x="208" y="28" width="64" height="36" rx="10" fill="#F6E2EE" />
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
              <circle cx="238" cy="46" r="18" fill="#8F4E7E" fillOpacity="0.16" />
              <circle cx="238" cy="46" r="5" fill="#8F4E7E" stroke="#FFFFFF" strokeWidth="2" />

              {/* User location ("YOU ARE HERE") */}
              <circle cx="152" cy="126" r="17" fill="#9D7DD9" fillOpacity="0.18" />
              <circle cx="152" cy="126" r="6.5" fill="#7652BA" stroke="#FFFFFF" strokeWidth="2.5" />
            </svg>

            {/* Map overlay labels */}
            <button
              type="button"
              onClick={() => onNavigate('risk-map')}
              className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-md shadow-[0_4px_10px_-3px_rgba(185,28,28,0.28)] border border-[#FECACA] border-b-2 text-[9px] font-bold tracking-wide text-[#B91C1C] cursor-pointer hover:bg-[#FEF2F2] transition-colors"
            >
              HIGH RISK AREAS
            </button>

            <div className="absolute top-[134px] left-1/2 -translate-x-1/2 bg-[#3A2859] text-white text-[8px] font-semibold tracking-wider px-2 py-0.5 rounded shadow-[0_4px_10px_-2px_rgba(58,40,89,0.4)] whitespace-nowrap">
              YOU ARE HERE
            </div>

            <button
              type="button"
              onClick={() => onNavigate('risk-map')}
              className="absolute bottom-2.5 right-2.5 bg-white/95 text-[#3A2859] text-[10px] font-semibold px-2.5 py-1 rounded-lg border border-[#E7CFE0] border-b-2 shadow-[0_4px_10px_-3px_rgba(58,40,89,0.18)] hover:bg-[#FDF2F6] cursor-pointer"
            >
              Open map →
            </button>
          </div>

          {/* Lower dashboard indicators inside phone */}
          <div className="p-3.5 space-y-2.5 bg-gradient-to-b from-[#F7EBF3] to-[#EFE0EC]">
            <div className="grid grid-cols-2 gap-2">
              <div className="subtile-3d rounded-xl p-2.5">
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span>Air Quality</span>
                  <Wind className="w-3 h-3 text-[#7652BA]" />
                </div>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="font-mono text-base font-bold text-[#3A2859] tabular-nums">
                    {airQuality ? airQuality.aqi : 95}
                  </span>
                  <span className="text-[10px] font-semibold" style={{ color: aqiTone.hex }}>
                    {aqiTone.label}
                  </span>
                </div>
              </div>

              <div className="subtile-3d rounded-xl p-2.5">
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
                className="btn-3d-safe flex items-center justify-center gap-1.5 py-2 rounded-xl text-white text-[11px] font-semibold cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                I&rsquo;m Safe
              </button>
              <button
                type="button"
                onClick={() => onNavigate('emergency-help')}
                className="btn-3d-light flex items-center justify-center gap-1.5 py-2 rounded-xl text-[#3A2859] text-[11px] font-semibold cursor-pointer"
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
