import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AdvancedMarker, Map as GoogleMap, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  Calendar,
  Clock,
  Info,
  Navigation,
  Plus,
  Route,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { HazardReport, PlannedJourney, RouteStop, UserLocation } from '../types/suraksha';
import { RISK_STYLES, searchLocations } from '../services/surakshaData';
import { analyzeSaferRoute } from '../services/phase3Data';
import { FitBoundsHelper, MapCircle, MapPolyline } from './GoogleMapHelpers';
import { GMP_ATTRIBUTION_IDS, GMP_MAP_ID, emitGmpQuotaExceeded } from '../services/googleMapsApi';

interface SaferRoutePanelProps {
  location: UserLocation;
  hazards: HazardReport[];
  schedules: PlannedJourney[];
  onChangeSchedules: (next: PlannedJourney[]) => void;
  presetDestination?: { name: string; lat: number; lng: number } | null;
}

const GoogleRoadRouteLayer: React.FC<{
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  onMetrics: (distanceKm: number, minutes: number) => void;
}> = ({ origin, destination, onMetrics }) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ReturnType<typeof google.maps.routes.Route.computeRoutes> } | null>(null);
  const onMetricsRef = useRef(onMetrics);

  useEffect(() => {
    onMetricsRef.current = onMetrics;
  });

  const requestKey = `${origin.lat.toFixed(4)},${origin.lng.toFixed(4)}->${destination.lat.toFixed(4)},${destination.lng.toFixed(4)}`;

  useEffect(() => {
    if (!map || !routesLib) return;
    if (lastKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;
    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      activePromise = routesLib.Route.computeRoutes({
        origin,
        destination,
        travelMode: 'DRIVING' as google.maps.TravelMode,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      });
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        inFlightRef.current = null;
        lastKeyRef.current = requestKey;
        const primary = routes?.[0];
        if (!primary) return;

        const created = primary.createPolylines();
        created.forEach((poly) => {
          poly.setOptions({ strokeColor: '#0D9488', strokeWeight: 5, strokeOpacity: 0.92 });
          poly.setMap(map);
        });
        polylinesRef.current = created;

        if (primary.viewport) {
          map.fitBounds(primary.viewport, 50);
        }
        if (primary.distanceMeters && primary.durationMillis) {
          onMetricsRef.current(
            Math.round((primary.distanceMeters / 1000) * 10) / 10,
            Math.max(1, Math.round(primary.durationMillis / 60000))
          );
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        inFlightRef.current = null;
        lastKeyRef.current = requestKey;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT') || msg.includes('429')) {
          emitGmpQuotaExceeded();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [map, routesLib, requestKey]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
};

export const SaferRoutePanel: React.FC<SaferRoutePanelProps> = ({
  location,
  hazards,
  schedules,
  onChangeSchedules,
  presetDestination,
}) => {
  const [startText, setStartText] = useState(location.name);
  const [destText, setDestText] = useState(presetDestination?.name || `${location.name} Railway Terminal`);
  const [travelDate, setTravelDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [departureTime, setDepartureTime] = useState('16:00');
  const [stopInput, setStopInput] = useState('');
  const [stops, setStops] = useState<RouteStop[]>([]);
  const [analyzing, setAnalyzing] = useState(false);

  const [activeJourney, setActiveJourney] = useState<PlannedJourney>(() =>
    analyzeSaferRoute({
      start: { name: location.name, lat: location.lat, lng: location.lng },
      dest: {
        name: presetDestination?.name || `${location.name} East Transit Hub`,
        lat: presetDestination?.lat ?? location.lat + 0.026,
        lng: presetDestination?.lng ?? location.lng - 0.022,
      },
      stops: [],
      date: new Date().toISOString().slice(0, 10),
      departureTime: '16:00',
      hazards,
    })
  );

  const [googleRoadMetrics, setGoogleRoadMetrics] = useState<{ km: number; mins: number } | null>(null);

  useEffect(() => {
    if (presetDestination) {
      setDestText(presetDestination.name);
      setGoogleRoadMetrics(null);
      const computed = analyzeSaferRoute({
        start: { name: location.name, lat: location.lat, lng: location.lng },
        dest: presetDestination,
        stops: [],
        date: travelDate,
        departureTime,
        hazards,
      });
      setActiveJourney(computed);
    }
  }, [presetDestination]);

  const originalPathPts = useMemo(
    () => activeJourney.originalPath.map(([lat, lng]) => ({ lat, lng })),
    [activeJourney.originalPath]
  );
  const saferPathPts = useMemo(
    () => activeJourney.saferPath.map(([lat, lng]) => ({ lat, lng })),
    [activeJourney.saferPath]
  );
  const boundsPoints = useMemo(
    () => [...originalPathPts, ...saferPathPts],
    [originalPathPts, saferPathPts]
  );
  const boundsKey = `${activeJourney.startLat.toFixed(4)},${activeJourney.startLng.toFixed(4)}->${activeJourney.destLat.toFixed(4)},${activeJourney.destLng.toFixed(4)}`;

  const handleAddStop = () => {
    const trimmed = stopInput.trim();
    if (!trimmed) return;
    setStops((prev) => [...prev, { id: `st-${Date.now()}`, label: trimmed }]);
    setStopInput('');
  };

  const handleAnalyzeRoute = async (e: React.FormEvent, saveToSchedule = false) => {
    e.preventDefault();
    setAnalyzing(true);
    try {
      const startLabel = startText.trim() || location.name;
      const destLabel = destText.trim() || `${location.name} Transit Hub`;

      const startMatches =
        startLabel.toLowerCase() === location.name.toLowerCase()
          ? [location]
          : await searchLocations(startLabel);
      const destMatches = await searchLocations(destLabel);

      const startPoint = startMatches[0] || location;
      let destPoint = destMatches[0];
      if (!destPoint || (Math.abs(destPoint.lat - startPoint.lat) < 0.002 && Math.abs(destPoint.lng - startPoint.lng) < 0.002)) {
        // Anchor local destination relative to city when landmark isn't in geocoder
        destPoint = {
          id: `local-${Date.now()}`,
          name: destLabel,
          region: location.region,
          country: location.country,
          lat: startPoint.lat + 0.025,
          lng: startPoint.lng - 0.021,
        };
      }

      const journey = analyzeSaferRoute({
        start: { name: startPoint.name, lat: startPoint.lat, lng: startPoint.lng },
        dest: { name: destLabel, lat: destPoint.lat, lng: destPoint.lng },
        stops,
        date: travelDate,
        departureTime,
        hazards,
      });

      setActiveJourney(journey);
      if (saveToSchedule) {
        onChangeSchedules([journey, ...schedules].slice(0, 10));
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const riskStyle = RISK_STYLES[activeJourney.riskLevel];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Route & Schedule Planner Form */}
        <form
          onSubmit={(e) => {
            void handleAnalyzeRoute(e, false);
          }}
          className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 shadow-elevated p-6 space-y-4"
        >
          <div>
            <p className="text-xs font-semibold text-[#0F766E]">Safer Route Suggestion</p>
            <h2 className="font-display text-xl font-bold text-[#0B1B3B] mt-0.5">
              Plan Your Journey
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Analyses mapped Risk Map hazards along your path before you leave.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Starting location</label>
              <input
                type="text"
                value={startText}
                onChange={(e) => setStartText(e.target.value)}
                placeholder="Starting point"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Destination</label>
              <input
                type="text"
                value={destText}
                onChange={(e) => setDestText(e.target.value)}
                placeholder="Enter destination"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Date of travel</label>
                <input
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Departure time</label>
                <input
                  type="time"
                  value={departureTime}
                  onChange={(e) => setDepartureTime(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Optional stops</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={stopInput}
                  onChange={(e) => setStopInput(e.target.value)}
                  placeholder="Add stop (e.g., School, Clinic)"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddStop}
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-[#0B1B3B] hover:bg-slate-100 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {stops.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {stops.map((st) => (
                    <span
                      key={st.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-xs text-slate-700"
                    >
                      {st.label}
                      <button
                        type="button"
                        onClick={() => setStops(stops.filter((x) => x.id !== st.id))}
                        className="text-slate-400 hover:text-[#B91C1C] cursor-pointer"
                        aria-label={`Remove stop ${st.label}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            <button
              type="submit"
              disabled={analyzing}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer disabled:opacity-60"
            >
              <Route className="w-4 h-4" />
              {analyzing ? 'Analysing...' : 'Analyse Route'}
            </button>
            <button
              type="button"
              disabled={analyzing}
              onClick={(e) => {
                void handleAnalyzeRoute(e as unknown as React.FormEvent, true);
              }}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#0B1B3B] text-white text-sm font-semibold hover:bg-[#132954] transition-colors cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-[#5EEAD4]" />
              Save to Schedule
            </button>
          </div>
        </form>

        {/* Interactive Google Route Comparison Map */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-elevated bg-[#E8EEF5] h-[380px]">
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
              <FitBoundsHelper pointsKey={boundsKey} points={boundsPoints} padding={55} />

              <GoogleRoadRouteLayer
                origin={{ lat: activeJourney.startLat, lng: activeJourney.startLng }}
                destination={{ lat: activeJourney.destLat, lng: activeJourney.destLng }}
                onMetrics={(km, mins) => setGoogleRoadMetrics({ km, mins })}
              />

              {hazards
                .filter((h) => h.riskLevel !== 'low')
                .map((h) => {
                  const st = RISK_STYLES[h.riskLevel];
                  return (
                    <MapCircle
                      key={h.id}
                      center={{ lat: h.lat, lng: h.lng }}
                      radius={h.radiusMeters}
                      strokeColor={st.hex}
                      fillColor={st.hex}
                      fillOpacity={0.16}
                    />
                  );
                })}

              <MapPolyline
                path={originalPathPts}
                strokeColor={activeJourney.hazardsAlongRoute.length > 0 ? '#DC2626' : '#64748B'}
                strokeWeight={3}
                strokeOpacity={0.75}
                dashed
              />

              <MapPolyline
                path={saferPathPts}
                strokeColor="#1D4ED8"
                strokeWeight={3.5}
                strokeOpacity={0.85}
              />

              <AdvancedMarker position={{ lat: activeJourney.startLat, lng: activeJourney.startLng }}>
                <span className="bg-[#1D4ED8] text-white text-[10px] font-bold px-2 py-0.5 rounded border-2 border-white shadow">
                  START
                </span>
              </AdvancedMarker>

              <AdvancedMarker position={{ lat: activeJourney.destLat, lng: activeJourney.destLng }}>
                <span className="bg-[#0B1B3B] text-white text-[10px] font-bold px-2 py-0.5 rounded border-2 border-white shadow">
                  DESTINATION
                </span>
              </AdvancedMarker>
            </GoogleMap>

            <div className="pointer-events-none absolute top-3.5 right-3.5 z-10 bg-white/95 border border-slate-200 rounded-lg px-3 py-2 text-[11px] space-y-1 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="w-5 h-0.5 bg-[#0D9488] inline-block" />
                <span className="font-semibold text-[#0B1B3B]">Google Road Route</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-0.5 bg-[#1D4ED8] inline-block" />
                <span className="font-semibold text-[#0B1B3B]">Hazard-Detour Corridor</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 border-t-2 border-dashed border-[#DC2626] inline-block" />
                <span className="text-slate-600">Original Direct Path</span>
              </div>
            </div>
          </div>

          {/* Journey Summary */}
          <div className="rounded-2xl bg-white border border-slate-200 shadow-elevated p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500">
                  <span className={`font-semibold ${riskStyle.textClass}`}>
                    Original route: {riskStyle.label}
                  </span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span className="tabular-nums">{activeJourney.date} at {activeJourney.departureTime}</span>
                </p>
                <h3 className="font-display text-lg font-bold text-[#0B1B3B] mt-0.5">
                  {activeJourney.startName} → {activeJourney.destName}
                </h3>
              </div>
              <a
                href={`https://www.google.com/maps/dir/?api=1&origin=${activeJourney.startLat},${activeJourney.startLng}&destination=${activeJourney.destLat},${activeJourney.destLng}&travelmode=driving`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#0D9488] shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" />
                Open in Google Maps
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl bg-[#F8FAFC] p-3">
                <p className="text-slate-500">Original distance</p>
                <p className="font-mono text-base font-bold text-[#0B1B3B] tabular-nums mt-0.5">
                  {googleRoadMetrics ? `${googleRoadMetrics.km} km` : `${activeJourney.distanceKm} km`}
                </p>
              </div>
              <div className="rounded-xl bg-[#F0FDFA] p-3">
                <p className="text-[#0F766E]">Safer detour</p>
                <p className="font-mono text-base font-bold text-[#0F766E] tabular-nums mt-0.5">
                  {activeJourney.saferDistanceKm} km
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] p-3">
                <p className="text-slate-500">Road ETA</p>
                <p className="font-mono text-base font-bold text-[#0B1B3B] tabular-nums mt-0.5">
                  {googleRoadMetrics ? `${googleRoadMetrics.mins} min` : `${activeJourney.estMinutes} min`}
                </p>
              </div>
              <div className="rounded-xl bg-[#F0FDFA] p-3">
                <p className="text-[#0F766E]">Safer ETA</p>
                <p className="font-mono text-base font-bold text-[#0F766E] tabular-nums mt-0.5">
                  {activeJourney.saferEstMinutes} min
                </p>
              </div>
            </div>

            <p className={`text-sm leading-relaxed rounded-xl px-4 py-3 flex items-start gap-2.5 ${
              activeJourney.hazardsAlongRoute.length > 0
                ? 'bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E]'
                : 'bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534]'
            }`}>
              {activeJourney.hazardsAlongRoute.length > 0 ? (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{activeJourney.reasonText}</span>
            </p>

            <p className="text-[11px] text-slate-500 flex items-start gap-1.5 leading-relaxed">
              <Info className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0 mt-0.5" />
              <span>
                Data limitation: Suggested geometry avoids mapped DEMO DATA risk zones. Never assume
                a route is completely safe—check live traffic closures and municipal advisories.
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Daily Schedule Monitoring */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-elevated p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1B3B]">
              Daily Schedule Monitoring
            </h2>
            <p className="text-xs text-slate-500">
              Review saved trips for the day. Any notable risk overlap flags a reminder to review your route.
            </p>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">{schedules.length} saved trips</span>
        </div>

        {schedules.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-xl">
            No scheduled journeys saved yet. Use &ldquo;Save to Schedule&rdquo; above to track multiple trips.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {schedules.map((trip) => (
              <div key={trip.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span className="font-semibold text-[#0B1B3B] tabular-nums">
                      {trip.date} · {trip.departureTime}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={RISK_STYLES[trip.riskLevel].textClass}>
                      {RISK_STYLES[trip.riskLevel].label}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#0B1B3B]">
                    {trip.startName} → {trip.destName}
                  </p>
                  {trip.conditionChangedAlert && (
                    <p className="text-xs text-[#B45309] font-medium">
                      {trip.conditionChangedAlert}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveJourney(trip)}
                    className="px-3 py-1.5 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] text-xs font-semibold hover:bg-[#DBEAFE] cursor-pointer"
                  >
                    View route
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeSchedules(schedules.filter((s) => s.id !== trip.id))}
                    className="p-1.5 text-slate-400 hover:text-[#B91C1C] cursor-pointer"
                    aria-label="Remove scheduled trip"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
