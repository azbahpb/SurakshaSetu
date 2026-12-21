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
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#F6F9FD] to-[#F6F8FB] border-b border-slate-200/70">
        <div
          className="absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_78%_30%,rgba(29,78,216,0.09),transparent_58%),radial-gradient(ellipse_at_12%_15%,rgba(13,148,136,0.07),transparent_50%)] pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            <div className="lg:col-span-7 max-w-2xl">
              <p className="text-[14px] font-semibold tracking-[0.01em] text-[#0F766E]">
                Action to Precaution.
              </p>

              <h1 className="font-display mt-3 text-[clamp(2.25rem,4.1vw,3.65rem)] font-bold leading-[1.09] tracking-[-0.03em] text-[#0B1B3B] [text-wrap:balance]">
                Welcome to SurakshaSetu,{' '}
                <span className="text-[#1D4ED8]">{userProfile.name}!</span>
              </h1>

              <h2 className="font-display mt-4 text-[clamp(1.35rem,2.1vw,1.8rem)] font-semibold tracking-[-0.02em] text-slate-800">
                How may I help you today?
              </h2>

              <p className="mt-4 text-[16px] leading-[1.68] text-slate-600 max-w-[58ch]">
                SurakshaSetu brings weather awareness, air quality guidance, and clear local risk
                visibility together—helping you and your community stay informed, calm, and
                prepared before everyday environmental hazards escalate.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate('ai-assistant')}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#1D4ED8] text-white text-[15px] font-semibold shadow-[0_10px_24px_-6px_rgba(29,78,216,0.45)] hover:bg-[#1E40AF] active:scale-[0.99] transition-all whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Open AI Assistant
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('risk-map')}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-white border border-slate-300 text-[#0B1B3B] text-[15px] font-semibold hover:bg-slate-50 hover:border-slate-400 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-[#0F766E]" />
                  Explore Risk Map
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-slate-500">
                <span className="inline-flex items-center gap-1.5 text-[#0B1B3B] font-medium">
                  <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  {location.name}
                  {location.region ? `, ${location.region}` : ''}
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenLocationPicker}
                  className="text-[#1D4ED8] font-medium hover:underline cursor-pointer"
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
            <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-[#0B1B3B]">
              Local Conditions Overview
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Weather, air quality, and active location details for {location.name}.
            </p>
          </div>
          <button
            type="button"
            onClick={onRetryData}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#1D4ED8] hover:text-[#0B1B3B] transition-colors self-start sm:self-auto cursor-pointer"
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Weather Panel */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 shadow-elevated p-6 flex flex-col justify-between">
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
                    <span className="font-semibold text-[#0B1B3B]">Weather</span>
                    <span className="tabular-nums">
                      {weather?.isLive ? `Live · ${weather.sourceName}` : 'DEMO DATA'} · {weather?.updatedAt}
                    </span>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-display text-5xl font-bold tracking-[-0.03em] text-[#0B1B3B] tabular-nums">
                        {weather ? `${weather.temperatureC}°C` : '—'}
                      </div>
                      <p className="text-[15px] font-medium text-slate-700 mt-1">
                        {weather?.description ?? 'Unavailable'}
                      </p>
                      <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                        Feels like {weather?.feelsLikeC ?? '—'}°C · Humidity {weather?.humidityPct ?? '—'}% · Wind {weather?.windKmh ?? '—'} km/h
                      </p>
                    </div>
                    <div className="w-16 h-16 rounded-2xl bg-[#EFF6FF] flex items-center justify-center text-[#1D4ED8] shrink-0">
                      <WeatherIcon code={weather?.weatherCode ?? 2} className="w-9 h-9" />
                    </div>
                  </div>
                </div>

                {weather && weather.forecast.length > 0 && (
                  <div className="mt-7 pt-5 border-t border-slate-100">
                    <p className="text-xs font-medium text-slate-500 mb-3">5-day outlook</p>
                    <div className="grid grid-cols-5 gap-2">
                      {weather.forecast.map((day) => (
                        <div
                          key={day.dateLabel}
                          className="rounded-xl bg-[#F8FAFC] py-2.5 px-1.5 text-center flex flex-col items-center gap-1"
                        >
                          <span className="text-[11px] font-medium text-slate-600">
                            {day.dayName}
                          </span>
                          <WeatherIcon code={day.weatherCode} className="w-4 h-4 text-[#1D4ED8]" />
                          <span className="font-mono text-[11px] font-semibold text-[#0B1B3B] tabular-nums">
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
          <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200/90 shadow-elevated p-6 flex flex-col justify-between">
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
                    <span className="font-semibold text-[#0B1B3B] inline-flex items-center gap-1.5">
                      <Wind className="w-3.5 h-3.5 text-[#0F766E]" />
                      Air Quality (US AQI)
                    </span>
                    <span className="tabular-nums">
                      {airQuality?.isLive ? 'Live' : 'DEMO DATA'}
                    </span>
                  </div>

                  <div className="mt-5 flex items-baseline gap-3">
                    <span className="font-display text-5xl font-bold tracking-[-0.03em] text-[#0B1B3B] tabular-nums">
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
                    <div className="h-2.5 w-full rounded-full bg-gradient-to-r from-[#16A34A] via-[#D97706] to-[#DC2626] relative">
                      {airQuality && (
                        <span
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-[3px] shadow-sm transition-all duration-300"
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
          <div className="lg:col-span-3 rounded-2xl bg-[#0B1B3B] text-white shadow-elevated p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="font-semibold text-[#5EEAD4]">Your Location</span>
                <span>{location.isGpsDetected ? 'GPS' : 'Selected'}</span>
              </div>

              <div className="mt-5">
                <p className="font-display text-2xl font-bold tracking-[-0.02em] leading-tight">
                  {location.name}
                </p>
                <p className="text-sm text-slate-300 mt-1">
                  {[location.region, location.country].filter(Boolean).join(', ')}
                </p>
                <p className="font-mono text-xs text-slate-400 mt-3 tabular-nums">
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
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/18 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
              >
                <LocateFixed className="w-4 h-4 text-[#5EEAD4]" />
                {isDetectingGps ? 'Detecting...' : 'Detect GPS'}
              </button>
              <button
                type="button"
                onClick={onOpenLocationPicker}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#0B1B3B] text-sm font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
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
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#0B1B3B]">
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
              tone: 'text-[#1D4ED8] bg-[#EFF6FF]',
              onClick: () => onNavigate('risk-map', { filter: 'checker' }),
            },
            {
              label: 'View Risk Map',
              sub: 'Explore nearby zones',
              icon: Compass,
              tone: 'text-[#0F766E] bg-[#F0FDFA]',
              onClick: () => onNavigate('risk-map'),
            },
            {
              label: "I'm Safe",
              sub: 'Save local check-in',
              icon: ShieldCheck,
              tone: 'text-[#15803D] bg-[#F0FDF4]',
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
              tone: 'text-[#0B1B3B] bg-slate-100',
              onClick: () => onNavigate('risk-map', { filter: 'safe-places' }),
            },
            {
              label: 'Ask AI Assistant',
              sub: 'Preparedness guide',
              icon: MessageSquare,
              tone: 'text-[#1D4ED8] bg-[#EFF6FF]',
              onClick: () => onNavigate('ai-assistant'),
            },
          ].map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={action.onClick}
                className="group text-left rounded-2xl bg-white border border-slate-200/90 p-4 hover:border-[#1D4ED8]/40 hover:shadow-elevated transition-all duration-200 cursor-pointer"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${action.tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <p className="mt-3.5 text-[14px] font-semibold text-[#0B1B3B] group-hover:text-[#1D4ED8] transition-colors">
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
              <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-[#0B1B3B]">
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
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/60 rounded-xl self-start md:self-auto"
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
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-[#0B1B3B] shadow-sm'
                      : 'text-slate-600 hover:text-[#0B1B3B]'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        <div className="divide-y divide-slate-200 bg-white rounded-2xl border border-slate-200/90 shadow-elevated overflow-hidden">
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
                  className="p-6 hover:bg-[#FAFBFD] transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                      <span className={`font-semibold ${riskStyle.textClass}`}>
                        {riskStyle.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#0B1B3B]">
                        {alert.sourceCategory}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{alert.sourceName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{alert.updatedAt}</span>
                    </div>

                    <h3 className="font-display text-lg font-semibold text-[#0B1B3B] flex items-center gap-2">
                      <HazardIcon className="w-4 h-4 shrink-0" style={{ color: riskStyle.hex }} />
                      <span>{alert.title}</span>
                    </h3>

                    <p className="text-sm text-slate-600 leading-relaxed">{alert.summary}</p>
                    <p className="text-xs text-[#0F766E] font-medium">
                      Recommended step: {alert.action}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate('risk-map')}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1B3B] whitespace-nowrap shrink-0 self-start lg:self-center cursor-pointer"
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
          <div className="rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-[#15803D]">
              <CheckCircle2 className="w-5 h-5" />
              <h2 className="font-display text-lg font-bold text-[#0B1B3B]">
                Verified &amp; Coordinator-Approved Safety Updates
              </h2>
            </div>
            <div className="divide-y divide-[#BBF7D0]">
              {approvedAlerts.map((item) => (
                <article key={item.id} className="pt-3 first:pt-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#166534]">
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
          <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-[#0B1B3B]">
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
                className="group text-left rounded-2xl bg-white border border-slate-200/90 p-5 hover:border-[#1D4ED8]/40 hover:shadow-elevated transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mb-3.5">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#0B1B3B] group-hover:text-[#1D4ED8] transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E]">
                  Open tool <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
