import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AdvancedMarker, Map as GoogleMap } from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Compass,
  Info,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  HazardReport,
  HazardType,
  PlannedJourney,
  SafetyCheckResult,
  UserLocation,
} from '../types/suraksha';
import {
  HAZARD_META,
  RISK_STYLES,
  runLocationSafetyCheck,
} from '../services/surakshaData';
import { WeatherIcon } from '../components/WeatherIcon';
import { SaferRoutePanel } from '../components/SaferRoutePanel';
import { SafePlaceFinderPanel } from '../components/SafePlaceFinderPanel';
import { MapCameraSync, MapCircle } from '../components/GoogleMapHelpers';
import { GMP_ATTRIBUTION_IDS, GMP_MAP_ID } from '../services/googleMapsApi';
import { INDIA_REGIONAL_PULSE } from '../data/indiaPreparednessData';

interface RiskMapPageProps {
  location: UserLocation;
  hazards: HazardReport[];
  schedules: PlannedJourney[];
  onChangeSchedules: (next: PlannedJourney[]) => void;
  onOpenLocationPicker: () => void;
  onRequestGps: () => Promise<void>;
  isDetectingGps: boolean;
  gpsError: string | null;
  initialFocus?: 'all' | 'low-risk' | 'checker' | 'safer-route' | 'safe-places';
  onClearFocus?: () => void;
}

const HAZARD_FILTERS: Array<{ id: 'all' | HazardType; label: string }> = [
  { id: 'all', label: 'All hazards' },
  { id: 'flood', label: 'Floods' },
  { id: 'heatwave', label: 'Heatwaves' },
  { id: 'air-pollution', label: 'Air pollution' },
  { id: 'drought', label: 'Droughts' },
  { id: 'severe-weather', label: 'Severe weather' },
  { id: 'other', label: 'Other hazards' },
];

export const RiskMapPage: React.FC<RiskMapPageProps> = ({
  location,
  hazards,
  schedules,
  onChangeSchedules,
  onOpenLocationPicker,
  onRequestGps,
  isDetectingGps,
  gpsError,
  initialFocus = 'all',
  onClearFocus,
}) => {
  const [viewMode, setViewMode] = useState<'map' | 'safer-route' | 'safe-places'>(
    initialFocus === 'safer-route'
      ? 'safer-route'
      : initialFocus === 'safe-places'
      ? 'safe-places'
      : 'map'
  );
  const [routePresetDest, setRoutePresetDest] = useState<{ name: string; lat: number; lng: number } | null>(null);

  const [selectedFilter, setSelectedFilter] = useState<'all' | HazardType>('all');
  const [onlyLowRisk, setOnlyLowRisk] = useState(initialFocus === 'low-risk');
  const [selectedHazardId, setSelectedHazardId] = useState<string | null>(
    hazards.find((h) => h.riskLevel === 'high')?.id || hazards[0]?.id || null
  );

  // Location Safety Checker state
  const [checkerQuery, setCheckerQuery] = useState('');
  const [checkerLoading, setCheckerLoading] = useState(false);
  const [checkerError, setCheckerError] = useState<string | null>(null);
  const [checkerResult, setCheckerResult] = useState<SafetyCheckResult | null>(null);

  const [focusTarget, setFocusTarget] = useState<{ lat: number; lng: number; zoom?: number; seq: number }>({
    lat: location.lat,
    lng: location.lng,
    zoom: 13,
    seq: 0,
  });
  const checkerSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (initialFocus === 'low-risk') {
      setViewMode('safe-places');
      setOnlyLowRisk(true);
      setSelectedFilter('all');
      onClearFocus?.();
    } else if (initialFocus === 'safe-places') {
      setViewMode('safe-places');
      onClearFocus?.();
    } else if (initialFocus === 'safer-route') {
      setViewMode('safer-route');
      onClearFocus?.();
    } else if (initialFocus === 'checker') {
      setViewMode('map');
      window.setTimeout(() => {
        checkerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
      onClearFocus?.();
    }
  }, [initialFocus, onClearFocus]);

  const visibleHazards = useMemo(() => {
    return hazards.filter((h) => {
      if (onlyLowRisk && h.riskLevel !== 'low') return false;
      if (selectedFilter !== 'all' && h.type !== selectedFilter) return false;
      return true;
    });
  }, [hazards, selectedFilter, onlyLowRisk]);

  const selectedHazard = useMemo(() => {
    if (!selectedHazardId) return null;
    return hazards.find((h) => h.id === selectedHazardId) || null;
  }, [hazards, selectedHazardId]);

  const highRiskCount = useMemo(
    () => hazards.filter((h) => h.riskLevel === 'high').length,
    [hazards]
  );

  useEffect(() => {
    setFocusTarget((prev) => ({ lat: location.lat, lng: location.lng, zoom: 13, seq: prev.seq + 1 }));
  }, [location.lat, location.lng]);

  const handleSelectListItem = (hazard: HazardReport) => {
    setSelectedHazardId(hazard.id);
    setFocusTarget((prev) => ({ lat: hazard.lat, lng: hazard.lng, zoom: 14, seq: prev.seq + 1 }));
  };

  const handleRecenter = () => {
    setFocusTarget((prev) => ({ lat: location.lat, lng: location.lng, zoom: 13, seq: prev.seq + 1 }));
  };

  const handleViewIndia = () => {
    setFocusTarget((prev) => ({ lat: 21.1458, lng: 79.0882, zoom: 5, seq: prev.seq + 1 }));
  };

  const handleCheckSafety = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = checkerQuery.trim() || location.name;
    setCheckerLoading(true);
    setCheckerError(null);
    try {
      const res = await runLocationSafetyCheck(target, location);
      setCheckerResult(res);
    } catch {
      setCheckerError('Unable to complete the location check right now. Please try again.');
    } finally {
      setCheckerLoading(false);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 space-y-12">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-slate-500">
            <span className="text-[#7F416F] font-semibold">Interactive Risk Map</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 rounded">
              DEMO DATA
            </span>
          </div>
          <h1 className="font-display mt-2 text-3xl sm:text-[36px] font-bold tracking-[-0.025em] text-[#3A2859]">
            Surrounding Safety &amp; Risk Zones
          </h1>
          <p className="mt-2 text-[15px] text-slate-600 max-w-2xl leading-relaxed">
            Explore mapped hazard areas around <strong>{location.name}</strong> with distance
            calculations from your current position. Click any marker for details and precautions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              void onRequestGps();
            }}
            disabled={isDetectingGps}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3A2859] text-white text-sm font-medium hover:bg-[#4C3572] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <LocateFixed className="w-4 h-4 text-[#F4CBE0]" />
            {isDetectingGps ? 'Locating...' : 'Use GPS Location'}
          </button>
          <button
            type="button"
            onClick={onOpenLocationPicker}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-[#3A2859] text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4 text-slate-500" />
            Search Locality
          </button>
        </div>
      </div>

      {gpsError && (
        <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-4 py-3 text-sm text-[#92400E] flex items-center justify-between gap-4">
          <span>{gpsError}</span>
          <button
            type="button"
            onClick={onOpenLocationPicker}
            className="text-xs font-semibold underline shrink-0 cursor-pointer"
          >
            Choose manually
          </button>
        </div>
      )}

      {/* Navigation Mode Switcher (Risk Map | Safer Route | Safe Place Finder) */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl w-fit">
        {[
          { id: 'map', label: 'Risk Map & Checker' },
          { id: 'safer-route', label: 'Safer Route' },
          { id: 'safe-places', label: 'Safe Place Finder' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setViewMode(tab.id as 'map' | 'safer-route' | 'safe-places')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === tab.id ? 'bg-white text-[#3A2859] shadow-sm' : 'text-slate-600 hover:text-[#3A2859]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {viewMode === 'safer-route' && (
        <SaferRoutePanel
          location={location}
          hazards={hazards}
          schedules={schedules}
          onChangeSchedules={onChangeSchedules}
          presetDestination={routePresetDest}
        />
      )}

      {viewMode === 'safe-places' && (
        <SafePlaceFinderPanel
          location={location}
          onOpenLocationPicker={onOpenLocationPicker}
          onRequestGps={onRequestGps}
          onRouteToPlace={(place) => {
            setRoutePresetDest(place);
            setViewMode('safer-route');
          }}
        />
      )}

      {viewMode === 'map' && (
        <div className="space-y-12">
      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by hazard type">
          {HAZARD_FILTERS.map((f) => {
            const active = selectedFilter === f.id && !onlyLowRisk;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setOnlyLowRisk(false);
                  setSelectedFilter(f.id);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#7652BA] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setOnlyLowRisk((v) => !v);
              setSelectedFilter('all');
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              onlyLowRisk
                ? 'bg-[#6F3560] text-white'
                : 'bg-white border border-slate-200 text-[#6F3560] hover:bg-[#FDECF5]'
            }`}
          >
            Low-risk hubs only
          </button>
          <button
            type="button"
            onClick={handleViewIndia}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#F3EEFC] border border-[#DED1F6] text-[#573691] hover:bg-[#EBE2FA] transition-colors whitespace-nowrap cursor-pointer"
          >
            All-India View
          </button>
        </div>

        {/* Colour legend (with explicit text labels) */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
            High risk
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
            Moderate risk
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#8F4E7E]" />
            Low risk
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#7652BA]" />
            You are here
          </span>
          <span className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
            Labels: Official · Verified · Community · Demo · Unavailable
          </span>
        </div>
      </div>

      {/* Main Map + Side Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 relative rounded-2xl overflow-hidden border border-slate-200 shadow-elevated bg-[#F4EEF9] h-[440px] lg:h-[540px]">
          <GoogleMap
            mapId={GMP_MAP_ID}
            internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
            defaultCenter={{ lat: location.lat, lng: location.lng }}
            defaultZoom={13}
            gestureHandling="greedy"
            streetViewControl={false}
            mapTypeControl={false}
            className="w-full h-full"
          >
            <MapCameraSync
              key={focusTarget.seq}
              centerLat={focusTarget.lat}
              centerLng={focusTarget.lng}
              zoom={focusTarget.zoom}
            />

            <AdvancedMarker position={{ lat: location.lat, lng: location.lng }} zIndex={900}>
              <div className="flex flex-col items-center -translate-y-1">
                <div className="relative w-7 h-7 flex items-center justify-center">
                  <span className="user-beacon-ring absolute inset-0 rounded-full bg-[#7652BA]/35" />
                  <span className="w-4 h-4 rounded-full bg-[#7652BA] border-[3px] border-white shadow-md" />
                </div>
                <span className="mt-0.5 bg-[#3A2859] text-white text-[10px] font-bold tracking-wider px-2 py-0.5 rounded shadow">
                  YOU ARE HERE
                </span>
              </div>
            </AdvancedMarker>

            {visibleHazards.map((h) => {
              const style = RISK_STYLES[h.riskLevel];
              const isSelected = h.id === selectedHazardId;
              return (
                <React.Fragment key={h.id}>
                  <MapCircle
                    center={{ lat: h.lat, lng: h.lng }}
                    radius={h.radiusMeters}
                    strokeColor={style.hex}
                    strokeOpacity={isSelected ? 0.9 : 0.65}
                    strokeWeight={isSelected ? 2.5 : 1.5}
                    fillColor={style.hex}
                    fillOpacity={isSelected ? 0.24 : 0.14}
                    onClick={() => {
                      setSelectedHazardId(h.id);
                      setFocusTarget((prev) => ({ lat: h.lat, lng: h.lng, zoom: 14, seq: prev.seq + 1 }));
                    }}
                  />
                  <AdvancedMarker
                    position={{ lat: h.lat, lng: h.lng }}
                    zIndex={isSelected ? 700 : h.riskLevel === 'high' ? 500 : 300}
                    title={`${h.shortLabel} · ${h.distanceKm} km`}
                    onClick={() => {
                      setSelectedHazardId(h.id);
                      setFocusTarget((prev) => ({ lat: h.lat, lng: h.lng, zoom: 14, seq: prev.seq + 1 }));
                    }}
                  >
                    <button
                      type="button"
                      aria-label={h.areaName}
                      className="rounded-full border-[3px] border-white shadow-md cursor-pointer transition-transform hover:scale-110"
                      style={{
                        width: isSelected ? 24 : 18,
                        height: isSelected ? 24 : 18,
                        backgroundColor: style.hex,
                      }}
                    />
                  </AdvancedMarker>
                </React.Fragment>
              );
            })}

            {INDIA_REGIONAL_PULSE.map((region) => {
              const rStyle = RISK_STYLES[region.riskLevel];
              return (
                <AdvancedMarker
                  key={region.id}
                  position={{ lat: region.lat, lng: region.lng }}
                  zIndex={200}
                  title={`${region.city} (${region.regionLabel}) — ${region.summary} [Demo]`}
                  onClick={() => {
                    setFocusTarget((prev) => ({
                      lat: region.lat,
                      lng: region.lng,
                      zoom: 11,
                      seq: prev.seq + 1,
                    }));
                  }}
                >
                  <div className="flex flex-col items-center">
                    <span
                      className="w-3.5 h-3.5 rounded-full border-2 border-white shadow"
                      style={{ backgroundColor: rStyle.hex }}
                    />
                    <span className="mt-0.5 bg-[#3A2859]/90 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded whitespace-nowrap shadow">
                      {region.city}
                    </span>
                  </div>
                </AdvancedMarker>
              );
            })}
          </GoogleMap>

          {/* Prominent map label */}
          <div className="pointer-events-none absolute top-4 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-2">
            <div className="bg-white/95 backdrop-blur-sm border border-[#FECACA] shadow-sm rounded-lg px-3.5 py-2 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#DC2626]" />
              <span className="text-xs font-bold tracking-[0.06em] text-[#B91C1C]">
                HIGH RISK AREAS
              </span>
              <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                ({highRiskCount} demo)
              </span>
            </div>

            <button
              type="button"
              onClick={handleRecenter}
              className="pointer-events-auto inline-flex items-center gap-1.5 bg-white/95 backdrop-blur-sm border border-slate-200 shadow-sm rounded-lg px-3 py-2 text-xs font-semibold text-[#3A2859] hover:bg-slate-50 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-[#7652BA]" />
              Re-center
            </button>
          </div>

          <div className="pointer-events-none absolute bottom-4 left-4 z-10 bg-[#3A2859]/90 backdrop-blur-sm text-white text-[11px] font-medium px-3 py-1.5 rounded-lg">
            Google Maps · Sample risk overlays near {location.name} (DEMO DATA)
          </div>
        </div>

        {/* Selected Marker Detail Panel */}
        <aside className="lg:col-span-4 rounded-2xl bg-white border border-slate-200 shadow-elevated p-6 flex flex-col justify-between">
          {selectedHazard ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5">
                    <span
                      className={`font-semibold ${RISK_STYLES[selectedHazard.riskLevel].textClass}`}
                    >
                      {RISK_STYLES[selectedHazard.riskLevel].label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{HAZARD_META[selectedHazard.type].label}</span>
                  </p>
                  <h2 className="font-display text-xl font-bold text-[#3A2859] mt-1 leading-snug">
                    {selectedHazard.areaName}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedHazardId(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                  aria-label="Clear selected hazard"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 pb-4 border-b border-slate-100">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#3A2859] tabular-nums">
                  <MapPin className="w-3.5 h-3.5 text-[#7652BA]" />
                  {selectedHazard.distanceKm} km from you
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  Updated {selectedHazard.lastUpdated}
                </span>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1.5">Situation summary</h3>
                <p className="text-sm leading-relaxed text-slate-700">
                  {selectedHazard.description}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1.5">Source</h3>
                <p className="text-xs font-medium text-[#3A2859]">
                  {selectedHazard.sourceCategory}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">{selectedHazard.sourceName}</p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-2">
                  Recommended precautions
                </h3>
                <ul className="space-y-2">
                  {selectedHazard.precautions.map((step) => (
                    <li key={step} className="text-[13px] text-slate-700 flex items-start gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#7F416F] shrink-0 mt-0.5" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F3EEFC] text-[#7652BA] mx-auto flex items-center justify-center">
                <MapPin className="w-6 h-6" />
              </div>
              <h2 className="font-display text-lg font-semibold text-[#3A2859]">
                Select a risk marker
              </h2>
              <p className="text-sm text-slate-500 max-w-xs mx-auto leading-relaxed">
                Click any marker on the map or choose an item from the nearby list below to inspect
                details, source attribution, and precautions.
              </p>
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
            Marker coordinates and hazard descriptions are clearly marked demonstration scenarios for
            Phase 1 testing.
          </div>
        </aside>
      </div>

      {/* Nearby Risk List */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#3A2859]">
              Nearby Areas &amp; Reports
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Sorted by distance from {location.name}. Select any row to focus the map.
            </p>
          </div>
          <span className="text-xs text-slate-500 tabular-nums shrink-0">
            {visibleHazards.length} shown
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-elevated divide-y divide-slate-100 overflow-hidden">
          {visibleHazards.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No demonstration areas match the current hazard filter.
            </div>
          ) : (
            visibleHazards.map((h) => {
              const style = RISK_STYLES[h.riskLevel];
              const active = h.id === selectedHazardId;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => handleSelectListItem(h)}
                  className={`w-full text-left px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors cursor-pointer ${
                    active ? 'bg-[#F3EEFC]/60' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: style.hex }}
                        aria-hidden="true"
                      />
                      <span className="text-[15px] font-semibold text-[#3A2859]">
                        {h.shortLabel} – <span className="tabular-nums">{h.distanceKm} km away.</span>
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 sm:pl-4.5">
                      {h.areaName} · {HAZARD_META[h.type].shortLabel} · {h.sourceCategory} · {h.lastUpdated}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 sm:shrink-0">
                    <span className={`text-xs font-semibold ${style.textClass}`}>
                      {style.label}
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Integrated Location Safety Checker */}
      <section
        ref={checkerSectionRef}
        id="location-safety-checker"
        className="rounded-3xl bg-[#3A2859] text-white p-6 sm:p-10 shadow-elevated scroll-mt-24"
      >
        <div className="max-w-3xl">
          <p className="text-xs font-semibold tracking-wide text-[#F4CBE0]">
            Location Safety Checker
          </p>
          <h2 className="font-display mt-2 text-2xl sm:text-3xl font-bold tracking-[-0.02em]">
            Heading somewhere new? Check conditions first.
          </h2>
          <p className="mt-2.5 text-sm sm:text-[15px] text-slate-300 leading-relaxed">
            Enter any locality, neighbourhood, or city to review weather, air quality, nearby
            mapped hazards, and practical precautions before you travel.
          </p>

          <form onSubmit={handleCheckSafety} className="mt-6 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={checkerQuery}
                onChange={(e) => setCheckerQuery(e.target.value)}
                placeholder={`Enter locality or city (e.g., ${location.name}, Pune, Bengaluru)`}
                className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-white text-[#0F172A] placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#F4CBE0]"
                aria-label="Enter locality or destination"
              />
            </div>
            <button
              type="submit"
              disabled={checkerLoading}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#A86495] hover:bg-[#C489B4] text-white text-sm font-bold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70"
            >
              {checkerLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  CHECKING...
                </>
              ) : (
                'CHECK LOCATION SAFETY'
              )}
            </button>
          </form>
        </div>

        {checkerError && (
          <p className="mt-5 text-sm text-[#FDE68A] bg-white/10 rounded-xl px-4 py-3">
            {checkerError}
          </p>
        )}

        {checkerResult && (
          <div className="mt-8 rounded-2xl bg-white text-[#0F172A] p-6 sm:p-7 space-y-6">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-slate-100">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500">
                  <span className="font-semibold text-[#3A2859]">
                    {checkerResult.resolvedLocation.name}
                    {checkerResult.resolvedLocation.region
                      ? `, ${checkerResult.resolvedLocation.region}`
                      : ''}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Checked at {checkerResult.checkedAt}</span>
                </div>
                <h3 className="font-display text-2xl font-bold text-[#3A2859] mt-1.5 flex items-center gap-2.5">
                  <span
                    className={`inline-block w-3 h-3 rounded-full ${
                      checkerResult.riskLevel === 'high'
                        ? 'bg-[#DC2626]'
                        : checkerResult.riskLevel === 'moderate'
                        ? 'bg-[#D97706]'
                        : 'bg-[#8F4E7E]'
                    }`}
                  />
                  {checkerResult.riskCategory}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-4 bg-[#F7EBF3] rounded-xl px-4 py-3 border border-slate-200/80">
                <div className="flex items-center gap-2">
                  <WeatherIcon code={checkerResult.weather.weatherCode} className="w-5 h-5 text-[#7652BA]" />
                  <div>
                    <p className="font-mono text-sm font-bold text-[#3A2859] tabular-nums">
                      {checkerResult.weather.temperatureC}°C
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {checkerResult.weather.description}
                    </p>
                  </div>
                </div>
                <div className="w-px h-8 bg-slate-200" aria-hidden="true" />
                <div>
                  <p className="font-mono text-sm font-bold text-[#3A2859] tabular-nums">
                    AQI {checkerResult.airQuality.aqi}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {checkerResult.airQuality.category}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <h4 className="text-xs font-semibold text-slate-500 mb-2.5">
                  Identified concerns
                </h4>
                {checkerResult.concerns.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    No elevated indicators stood out in the currently connected feeds.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {checkerResult.concerns.map((c) => (
                      <li key={c} className="text-sm text-slate-700 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-500 mb-2.5">
                  Nearby mapped hazards (DEMO DATA)
                </h4>
                <ul className="space-y-2">
                  {checkerResult.nearbyHazards.map((h) => (
                    <li key={h.id} className="text-sm text-slate-700 flex items-center justify-between gap-2">
                      <span className="truncate">{h.shortLabel}</span>
                      <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                        {h.distanceKm} km
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-500 mb-2.5">
                  Recommended precautions
                </h4>
                <ul className="space-y-2">
                  {checkerResult.precautions.map((p) => (
                    <li key={p} className="text-sm text-slate-700 flex items-start gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#7F416F] shrink-0 mt-0.5" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-xl bg-[#F7EBF3] border border-slate-200 px-4 py-3.5 flex items-start gap-3 text-xs text-slate-600 leading-relaxed">
              <Info className="w-4 h-4 text-[#7652BA] shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-[#3A2859]">{checkerResult.coverageNote}</p>
                <p className="mt-1.5 text-slate-500">
                  Sources: {checkerResult.dataSources.join(' · ')}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>
        </div>
      )}
    </div>
  );
};
