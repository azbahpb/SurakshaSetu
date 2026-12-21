import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Compass,
  Droplets,
  HelpCircle,
  LocateFixed,
  MapPin,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wind,
  AlertTriangle,
  Building2,
  CheckCircle2,
  HandHeart,
  PiggyBank,
  Radio,
  Route,
  Users,
} from 'lucide-react';
import type {
  AdminAlertProposal,
  AirQualityData,
  AppPage,
  CheckInPreference,
  HazardReport,
  RiskAlert,
  SourceCategory,
  UserLocation,
  UserProfile,
  WeatherData,
} from '../types/suraksha';
import { getAqiTone, RISK_STYLES } from '../services/surakshaData';
import { INDIA_REGIONAL_PULSE } from '../data/indiaPreparednessData';
import { HeroPhoneMockup } from '../components/HeroPhoneMockup';
import { WeatherIcon } from '../components/WeatherIcon';
import { DailySafetyCheckIn } from '../components/DailySafetyCheckIn';

interface HomePageProps {
  userProfile: UserProfile;
  location: UserLocation;
  weather: WeatherData | null;
  airQuality: AirQualityData | null;
  alerts: RiskAlert[];
  hazards: HazardReport[];
  isLoadingData: boolean;
  dataError: string | null;
  onRetryData: () => void;
  onOpenLocationPicker: () => void;
  onRequestGps: () => Promise<void>;
  isDetectingGps: boolean;
  onNavigate: (page: AppPage, options?: { filter?: 'all' | 'low-risk' | 'checker' | 'safer-route' | 'safe-places' }) => void;
  onMarkSafe: () => void;
  onOpenEmergencySheet: () => void;
  notificationPrefs: CheckInPreference;
  onChangePrefs: (next: CheckInPreference) => void;
  approvedAlerts: AdminAlertProposal[];
}

const SOURCE_FILTERS: Array<'All' | SourceCategory> = [
  'All',
  'Official Warning',
  'Community Report',
  'AI Assessment',
];

export const HomePage: React.FC<HomePageProps> = ({
  userProfile,
  location,
  weather,
  airQuality,
  alerts,
  hazards,
  isLoadingData,
  dataError,
  onRetryData,
  onOpenLocationPicker,
  onRequestGps,
  isDetectingGps,
  onNavigate,
  onMarkSafe,
  onOpenEmergencySheet,
  notificationPrefs,
  onChangePrefs,
  approvedAlerts,
}) => {
  const [sourceFilter, setSourceFilter] = useState<'All' | SourceCategory>('All');
  const [safeCheckInNote, setSafeCheckInNote] = useState<string | null>(null);

  const handleQuickSafe = () => {
    onMarkSafe();
    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setSafeCheckInNote(`Safe location noted at ${location.name} (${timeLabel}).`);
  };

  const filteredAlerts = useMemo(() => {
    if (sourceFilter === 'All') return alerts;
    return alerts.filter((a) => a.sourceCategory === sourceFilter);
  }, [alerts, sourceFilter]);

  const nearestHighHazard = useMemo(() => {
    return hazards.find((h) => h.riskLevel === 'high') || hazards[0] || null;
  }, [hazards]);

  const aqiTone = getAqiTone(airQuality?.aqi ?? 0);
  const aqiBarPercent = airQuality ? Math.min(100, Math.round((airQuality.aqi / 300) * 100)) : 0;

  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#FAF0F6] to-[#FDF2F6] border-b border-[#E7CFE0]/80">
        <div
          className="absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_at_78%_30%,rgba(118,82,186,0.14),transparent_58%),radial-gradient(ellipse_at_12%_15%,rgba(244,203,224,0.45),transparent_52%)] pointer-events-none"
          aria-hidden="true"
        />
        {/* Floating translucent 3D ambient spheres */}
        <div
          className="orb-float hidden md:block pointer-events-none absolute -top-12 right-[10%] w-44 h-44 rounded-full hero-orb-lavender opacity-75"
          aria-hidden="true"
        />
        <div
          className="orb-float-delayed hidden md:block pointer-events-none absolute bottom-10 right-[34%] w-24 h-24 rounded-full hero-orb-pink opacity-85"
          aria-hidden="true"
        />
        <div
          className="orb-float hidden lg:block pointer-events-none absolute top-24 -left-10 w-36 h-36 rounded-full hero-orb-pink opacity-60"
          aria-hidden="true"
        />

        <div className="relative max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            <div className="lg:col-span-7 max-w-2xl">
              <p className="text-[14px] font-semibold tracking-[0.01em] text-[#7F416F]">
                Action to Precaution.
              </p>

              <h1 className="font-display mt-3 text-[clamp(2.25rem,4.1vw,3.65rem)] font-bold leading-[1.09] tracking-[-0.03em] text-[#3A2859] [text-wrap:balance]">
                Hii <span className="text-[#7652BA]">{userProfile.name}</span>, how can
                SurakshaSetu help you?
              </h1>

              <h2 className="font-display mt-4 text-[clamp(1.2rem,1.9vw,1.55rem)] font-semibold tracking-[-0.02em] text-slate-700">
                Calm weather, air quality, and emergency readiness in one place.
              </h2>

              <p className="mt-3 text-[15px] leading-[1.68] text-slate-600 max-w-[58ch]">
                SurakshaSetu brings Google weather &amp; air quality readings, India-wide risk
                awareness, and AI preparedness guidance together—helping you and your family move
                from awareness to calm precaution.
              </p>

              {/* Prominent I'm Safe / I Need Help Status Actions */}
              <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
                <button
                  type="button"
                  onClick={handleQuickSafe}
                  className="btn-3d-safe inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-white text-[15px] font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-4.5 h-4.5" />
                  I&apos;m Safe
                </button>
                <button
                  type="button"
                  onClick={onOpenEmergencySheet}
                  className="btn-3d-danger inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-white text-[15px] font-semibold cursor-pointer"
                >
                  <AlertTriangle className="w-4.5 h-4.5" />
                  I Need Help
                </button>
              </div>

              {safeCheckInNote && (
                <p className="mt-3 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FCEBF4] border border-[#EBC4DC] shadow-sm text-xs font-medium text-[#632C55]">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{safeCheckInNote}</span>
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('ai-assistant')}
                  className="btn-3d-lavender inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Open Suraksha AI
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('risk-map')}
                  className="btn-3d-light inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[#3A2859] text-sm font-semibold whitespace-nowrap cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-[#7F416F]" />
                  Explore Risk Map
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-slate-500">
                <span className="inline-flex items-center gap-1.5 text-[#3A2859] font-medium">
                  <MapPin className="w-3.5 h-3.5 text-[#7652BA]" />
                  {location.name}
                  {location.region ? `, ${location.region}` : ''}
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenLocationPicker}
                  className="text-[#7652BA] font-medium hover:underline cursor-pointer"
                >
                  Change location
                </button>
                <span aria-hidden="true">·</span>
                <span>
                  {weather?.isLive ? `Live weather · ${weather.sourceName}` : 'Weather · DEMO DATA'}
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <HeroPhoneMockup
                location={location}
                weather={weather}
                airQuality={airQuality}
                nearestHazard={nearestHighHazard}
                onNavigate={onNavigate}
                onMarkSafe={onMarkSafe}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Dashboard Overview */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-[#3A2859]">
              Local Conditions Overview
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Weather, air quality, and active location details for {location.name}.
            </p>
          </div>
          <button
            type="button"
            onClick={onRetryData}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#7652BA] hover:text-[#3A2859] transition-colors self-start sm:self-auto cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingData ? 'animate-spin' : ''}`} />
            Refresh readings
          </button>
        </div>

        {dataError && (
          <div className="mb-6 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-4 py-3 flex items-center justify-between gap-4 text-sm text-[#92400E]">
            <span>{dataError}</span>
            <button
              type="button"
              onClick={onRetryData}
              className="text-xs font-semibold underline shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        <div className="scene-3d grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Weather Panel */}
          <div className="lg:col-span-5 rounded-3xl card-3d p-6 flex flex-col justify-between">
            {isLoadingData && !weather ? (
              <div className="animate-pulse space-y-5">
                <div className="h-4 w-28 bg-slate-200 rounded" />
                <div className="h-14 w-44 bg-slate-200 rounded" />
                <div className="grid grid-cols-5 gap-2 pt-4">
                  {[0, 1, 2, 3, 4].map((k) => (
                    <div key={k} className="h-16 bg-slate-100 rounded-xl" />
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#3A2859]">Weather</span>
                    <span className="tabular-nums">
                      {weather?.isLive ? `Live · ${weather.sourceName}` : 'DEMO DATA'} · {weather?.updatedAt}
                    </span>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-display text-5xl font-bold tracking-[-0.03em] text-[#3A2859] tabular-nums">
                        {weather ? `${weather.temperatureC}°C` : '—'}
                      </div>
                      <p className="text-[15px] font-medium text-slate-700 mt-1">
                        {weather?.description ?? 'Unavailable'}
                      </p>
                      <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                        Feels like {weather?.feelsLikeC ?? '—'}°C · Humidity {weather?.humidityPct ?? '—'}% · Wind {weather?.windKmh ?? '—'} km/h
                      </p>
                    </div>
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#F7F3FD] to-[#E9DFFA] icon-3d flex items-center justify-center text-[#7652BA] shrink-0">
                      <WeatherIcon code={weather?.weatherCode ?? 2} className="w-9 h-9" />
                    </div>
                  </div>
                </div>

                {weather && weather.forecast.length > 0 && (
                  <div className="mt-7 pt-5 border-t border-[#E7CFE0]/60">
                    <p className="text-xs font-medium text-slate-500 mb-3">5-day outlook</p>
                    <div className="grid grid-cols-5 gap-2">
                      {weather.forecast.map((day) => (
                        <div
                          key={day.dateLabel}
                          className="subtile-3d rounded-xl py-2.5 px-1.5 text-center flex flex-col items-center gap-1"
                        >
                          <span className="text-[11px] font-medium text-slate-600">
                            {day.dayName}
                          </span>
                          <WeatherIcon code={day.weatherCode} className="w-4 h-4 text-[#7652BA]" />
                          <span className="font-mono text-[11px] font-semibold text-[#3A2859] tabular-nums">
                            {day.tempMax}°
                          </span>
                          <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                            {day.tempMin}°
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Air Quality Panel */}
          <div className="lg:col-span-4 rounded-3xl card-3d p-6 flex flex-col justify-between">
            {isLoadingData && !airQuality ? (
              <div className="animate-pulse space-y-5">
                <div className="h-4 w-24 bg-slate-200 rounded" />
                <div className="h-14 w-32 bg-slate-200 rounded" />
                <div className="h-3 w-full bg-slate-200 rounded-full" />
                <div className="h-12 w-full bg-slate-100 rounded-xl" />
              </div>
            ) : (
              <>
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#3A2859] inline-flex items-center gap-1.5">
                      <Wind className="w-3.5 h-3.5 text-[#7F416F]" />
                      Air Quality (US AQI)
                    </span>
                    <span className="tabular-nums">
                      {airQuality?.isLive ? 'Live' : 'DEMO DATA'}
                    </span>
                  </div>

                  <div className="mt-5 flex items-baseline gap-3">
                    <span className="font-display text-5xl font-bold tracking-[-0.03em] text-[#3A2859] tabular-nums">
                      {airQuality?.aqi ?? '—'}
                    </span>
                    <span
                      className={`text-sm font-semibold ${aqiTone.textClass}`}
                    >
                      {airQuality?.category ?? '—'}
                    </span>
                  </div>

                  {/* Colour-coded bar indicator */}
                  <div className="mt-5">
                    <div className="h-3 w-full rounded-full bg-gradient-to-r from-[#8F4E7E] via-[#D97706] to-[#DC2626] relative shadow-[inset_0_2px_4px_rgba(41,28,62,0.2)]">
                      {airQuality && (
                        <span
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white border-[3px] shadow-[0_4px_10px_rgba(41,28,62,0.28)] transition-all duration-300"
                          style={{ left: `${aqiBarPercent}%`, borderColor: aqiTone.hex }}
                          aria-label={`AQI position ${airQuality.aqi}`}
                        />
                      )}
                    </div>
                    <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1.5 tabular-nums">
                      <span>0 Good</span>
                      <span>100</span>
                      <span>200</span>
                      <span>300+</span>
                    </div>
                  </div>

                  <p className="mt-4 text-xs text-slate-500 tabular-nums">
                    PM2.5: <strong className="text-slate-700">{airQuality?.pm25 ?? '—'} µg/m³</strong>
                    <span className="mx-2" aria-hidden="true">·</span>
                    PM10: <strong className="text-slate-700">{airQuality?.pm10 ?? '—'} µg/m³</strong>
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  <p className="text-[11px] font-semibold text-slate-500 mb-1">
                    Health precaution
                  </p>
                  <p className="text-[13px] leading-relaxed text-slate-700">
                    {airQuality?.precaution ?? 'Air quality guidance is currently unavailable.'}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Active Location Panel */}
          <div className="lg:col-span-3 rounded-3xl card-3d-dark text-white p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="font-semibold text-[#F4CBE0]">Your Location</span>
                <span>{location.isGpsDetected ? 'GPS' : 'Selected'}</span>
              </div>

              <div className="mt-5">
                <p className="font-display text-2xl font-bold tracking-[-0.02em] leading-tight">
                  {location.name}
                </p>
                <p className="text-sm text-[#EADFF5] mt-1">
                  {[location.region, location.country].filter(Boolean).join(', ')}
                </p>
                <p className="font-mono text-xs text-[#C9B6F0]/85 mt-3 tabular-nums">
                  {location.lat.toFixed(4)}° N, {location.lng.toFixed(4)}° E
                </p>
              </div>
            </div>

            <div className="mt-7 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  void onRequestGps();
                }}
                disabled={isDetectingGps}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/14 hover:bg-white/22 border border-white/18 border-b-2 border-b-[#1E1330]/60 shadow-[0_8px_16px_-6px_rgba(0,0,0,0.28)] active:translate-y-[1px] text-white text-sm font-medium transition-all cursor-pointer disabled:opacity-60"
              >
                <LocateFixed className="w-4 h-4 text-[#F4CBE0]" />
                {isDetectingGps ? 'Detecting...' : 'Detect GPS'}
              </button>
              <button
                type="button"
                onClick={onOpenLocationPicker}
                className="btn-3d-light w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[#3A2859] text-sm font-semibold cursor-pointer"
              >
                Change Location
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Your Daily Safety Check-In */}
      <DailySafetyCheckIn
        location={location}
        weather={weather}
        airQuality={airQuality}
        hazards={hazards}
        prefs={notificationPrefs}
        onChangePrefs={onChangePrefs}
      />

      {/* Quick Actions */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="mb-6">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#3A2859]">
            Quick Actions
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Immediate steps to verify conditions, locate safer corridors, or reach guidance.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {[
            {
              label: 'Check My Location',
              sub: 'Run safety check',
              icon: LocateFixed,
              tone: 'text-[#7652BA] bg-[#F3EEFC]',
              onClick: () => onNavigate('risk-map', { filter: 'checker' }),
            },
            {
              label: 'View Risk Map',
              sub: 'Explore nearby zones',
              icon: Compass,
              tone: 'text-[#7F416F] bg-[#FDF0F7]',
              onClick: () => onNavigate('risk-map'),
            },
            {
              label: "I'm Safe",
              sub: 'Save local check-in',
              icon: ShieldCheck,
              tone: 'text-[#6F3560] bg-[#FDECF5]',
              onClick: onMarkSafe,
            },
            {
              label: 'I Need Help',
              sub: 'Helplines & triage',
              icon: HelpCircle,
              tone: 'text-[#B91C1C] bg-[#FEF2F2]',
              onClick: onOpenEmergencySheet,
            },
            {
              label: 'Find Safe Places',
              sub: 'Shelters & hospitals',
              icon: Building2,
              tone: 'text-[#3A2859] bg-slate-100',
              onClick: () => onNavigate('risk-map', { filter: 'safe-places' }),
            },
            {
              label: 'Ask AI Assistant',
              sub: 'Preparedness guide',
              icon: MessageSquare,
              tone: 'text-[#7652BA] bg-[#F3EEFC]',
              onClick: () => onNavigate('ai-assistant'),
            },
          ].map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={action.onClick}
                className="group tile-3d text-left rounded-2xl p-4 cursor-pointer"
              >
                <div className={`w-10 h-10 rounded-xl icon-3d flex items-center justify-center ${action.tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <p className="mt-3.5 text-[14px] font-semibold text-[#3A2859] group-hover:text-[#7652BA] transition-colors">
                  {action.label}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">{action.sub}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Risk Overview Section */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-[#3A2859]">
                Risk Overview
              </h2>
              <span className="text-[11px] font-semibold text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 rounded">
                DEMO DATA
              </span>
            </div>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Official warnings, community reports, and AI-generated assessments are always clearly
              distinguished so you can evaluate context calmly.
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-[#EFE0EC]/85 rounded-xl self-start md:self-auto shadow-inner"
            role="tablist"
            aria-label="Filter alerts by source"
          >
            {SOURCE_FILTERS.map((tab) => {
              const active = sourceFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSourceFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-[#3A2859] shadow-[0_3px_8px_-2px_rgba(58,40,89,0.16)] border-b border-[#E7CFE0]'
                      : 'text-slate-600 hover:text-[#3A2859]'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        <div className="divide-y divide-[#E7CFE0]/70 rounded-3xl card-3d overflow-hidden">
          {filteredAlerts.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No demonstration items match the selected source filter.
            </div>
          ) : (
            filteredAlerts.map((alert) => {
              const riskStyle = RISK_STYLES[alert.riskLevel];
              const HazardIcon = alert.hazardType === 'flood' ? Droplets : AlertTriangle;
              return (
                <article
                  key={alert.id}
                  className="p-6 hover:bg-[#FEF8FB] transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                      <span className={`font-semibold ${riskStyle.textClass}`}>
                        {riskStyle.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#3A2859]">
                        {alert.sourceCategory}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{alert.sourceName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{alert.updatedAt}</span>
                    </div>

                    <h3 className="font-display text-lg font-semibold text-[#3A2859] flex items-center gap-2">
                      <HazardIcon className="w-4 h-4 shrink-0" style={{ color: riskStyle.hex }} />
                      <span>{alert.title}</span>
                    </h3>

                    <p className="text-sm text-slate-600 leading-relaxed">{alert.summary}</p>
                    <p className="text-xs text-[#7F416F] font-medium">
                      Recommended step: {alert.action}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate('risk-map')}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7652BA] hover:text-[#3A2859] whitespace-nowrap shrink-0 self-start lg:self-center cursor-pointer"
                  >
                    Inspect on map
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* Human-Approved Official Updates from Admin Console */}
      {approvedAlerts.length > 0 && (
        <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-12">
          <div className="rounded-3xl bg-gradient-to-br from-[#FFF5FA] to-[#FDECF5] border border-[#EBC3DA] border-b-4 border-b-[#DDA9C8] shadow-elevated p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-[#6F3560]">
              <CheckCircle2 className="w-5 h-5" />
              <h2 className="font-display text-lg font-bold text-[#3A2859]">
                Verified &amp; Coordinator-Approved Safety Updates
              </h2>
            </div>
            <div className="divide-y divide-[#EBC3DA]">
              {approvedAlerts.map((item) => (
                <article key={item.id} className="pt-3 first:pt-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#632C55]">
                    <span className="font-semibold">{item.title}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.locationLabel}</span>
                    {item.reviewedBy && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Approved by {item.reviewedBy}</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{item.message}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Complete SurakshaSetu Ecosystem */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="mb-6">
          <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-[#3A2859]">
            Complete Preparedness Ecosystem
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Every SurakshaSetu tool connected into one calm, responsive platform.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Safer Route',
              desc: 'Compare daily travel schedules against reported waterlogging, heat, and AQI hazards.',
              icon: Route,
              onClick: () => onNavigate('risk-map', { filter: 'safer-route' }),
            },
            {
              title: 'Safe Place Finder',
              desc: 'Locate shelters, evacuation centres, hospitals, and emergency services nearby.',
              icon: Building2,
              onClick: () => onNavigate('risk-map', { filter: 'safe-places' }),
            },
            {
              title: 'Family Safety Circle',
              desc: 'Consent-based family sharing, safety status check-ins, and privacy controls.',
              icon: Users,
              onClick: () => onNavigate('family-safety'),
            },
            {
              title: 'Building Preparedness',
              desc: 'Society safety checkup checklists, inspection scheduling, and resident updates.',
              icon: ShieldCheck,
              onClick: () => onNavigate('building-preparedness'),
            },
            {
              title: 'My Emergency Fund',
              desc: 'Private, user-entered savings tracker with calm monthly preparedness reminders.',
              icon: PiggyBank,
              onClick: () => onNavigate('emergency-fund'),
            },
            {
              title: 'Give & Get',
              desc: 'Offer or request drinking water, food, chargers, medicines, and basic supplies.',
              icon: HandHeart,
              onClick: () => onNavigate('community'),
            },
            {
              title: 'Community Connect',
              desc: 'Emergency message relay prototype with clear status timeline and offline queue.',
              icon: Radio,
              onClick: () => onNavigate('community'),
            },
            {
              title: 'Admin & Approval Console',
              desc: 'Role-protected human review queue, incident verification, and audit history.',
              icon: AlertTriangle,
              onClick: () => onNavigate('admin'),
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={item.onClick}
                className="group tile-3d text-left rounded-2xl p-5 cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#F7F3FD] to-[#E8DFFA] icon-3d text-[#7652BA] flex items-center justify-center mb-3.5">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#3A2859] group-hover:text-[#7652BA] transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#7F416F]">
                  Open tool <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* All-India Regional Preparedness Pulse */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <p className="text-xs font-semibold text-[#7F416F]">
              All-India Coverage · Demonstration data
            </p>
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#3A2859] mt-1">
              Regional Watch Across India
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('risk-map')}
            className="text-sm font-semibold text-[#7652BA] hover:underline self-start sm:self-auto cursor-pointer"
          >
            Open India Risk Map →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {INDIA_REGIONAL_PULSE.map((region) => {
            const style = RISK_STYLES[region.riskLevel];
            return (
              <button
                key={region.id}
                type="button"
                onClick={() => onNavigate('risk-map')}
                className="tile-3d text-left rounded-2xl p-4 cursor-pointer flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-[#7652BA]">{region.regionLabel}</span>
                    <span className={`font-semibold ${style.textClass}`}>{style.label}</span>
                  </div>
                  <p className="font-display text-base font-bold text-[#3A2859] mt-1.5">
                    {region.city}
                  </p>
                  <p className="text-[11px] text-slate-500">{region.state}</p>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{region.summary}</p>
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded w-fit">
                  {region.statusTag}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
