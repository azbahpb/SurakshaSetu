import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AdvancedMarker, Map as GoogleMap } from '@vis.gl/react-google-maps';
import {
  Building2,
  LocateFixed,
  Navigation,
  PhoneCall,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { HazardType, SafePlace, SafePlaceCategory, UserLocation } from '../types/suraksha';
import { getDemoSafePlacesForLocation } from '../services/phase3Data';
import { FitBoundsHelper } from './GoogleMapHelpers';
import { GMP_ATTRIBUTION_IDS, GMP_MAP_ID, fetchGooglePlacesNearby } from '../services/googleMapsApi';

interface SafePlaceFinderPanelProps {
  location: UserLocation;
  onOpenLocationPicker: () => void;
  onRequestGps: () => Promise<void>;
  onRouteToPlace: (place: { name: string; lat: number; lng: number }) => void;
}

const DISASTER_FILTERS: Array<{ id: 'all' | HazardType; label: string }> = [
  { id: 'all', label: 'All situations' },
  { id: 'flood', label: 'Floods (Elevated only)' },
  { id: 'heatwave', label: 'Heatwaves (Cooling)' },
  { id: 'air-pollution', label: 'Air pollution' },
  { id: 'severe-weather', label: 'Severe weather' },
];

const CATEGORY_FILTERS: Array<'all' | SafePlaceCategory> = [
  'all',
  'Evacuation centre',
  'Emergency shelter',
  'Relief centre',
  'Hospital',
  'Police station',
  'Fire station',
];

export const SafePlaceFinderPanel: React.FC<SafePlaceFinderPanelProps> = ({
  location,
  onOpenLocationPicker,
  onRequestGps,
  onRouteToPlace,
}) => {
  const [disasterFilter, setDisasterFilter] = useState<'all' | HazardType>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SafePlaceCategory>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [livePlaces, setLivePlaces] = useState<SafePlace[]>([]);
  const lastLocationKeyRef = useRef<string>('');

  const locKey = `${location.lat.toFixed(3)},${location.lng.toFixed(3)}`;

  useEffect(() => {
    if (lastLocationKeyRef.current === locKey) return;
    let cancelled = false;
    fetchGooglePlacesNearby(location, ['hospital', 'police', 'fire_station'])
      .then((results) => {
        if (cancelled) return;
        lastLocationKeyRef.current = locKey;
        if (results && results.length > 0) {
          setLivePlaces(results);
        }
      })
      .catch(() => {
        if (!cancelled) lastLocationKeyRef.current = locKey;
      });
    return () => {
      cancelled = true;
    };
  }, [locKey]);

  const demoShelters = useMemo(
    () => getDemoSafePlacesForLocation(location).filter((p) => p.isVerifiedEvacuationShelter),
    [location]
  );

  const allPlaces = useMemo(() => {
    if (livePlaces.length > 0) {
      return [...demoShelters, ...livePlaces].sort((a, b) => a.distanceKm - b.distanceKm);
    }
    return getDemoSafePlacesForLocation(location);
  }, [livePlaces, demoShelters, location]);

  const filteredPlaces = useMemo(() => {
    return allPlaces.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (disasterFilter === 'flood' && !p.floodSafeElevation) return false;
      if (disasterFilter === 'heatwave' && !p.coolingAvailable) return false;
      if (disasterFilter !== 'all' && !p.suitableFor.includes(disasterFilter)) return false;
      return true;
    });
  }, [allPlaces, categoryFilter, disasterFilter]);

  const safestLocation = filteredPlaces.find((p) => p.isVerifiedEvacuationShelter) || filteredPlaces[0] || null;
  const activePlace = filteredPlaces.find((p) => p.id === selectedId) || safestLocation;

  const boundsPoints = useMemo(
    () => [{ lat: location.lat, lng: location.lng }, ...filteredPlaces.map((p) => ({ lat: p.lat, lng: p.lng }))],
    [location.lat, location.lng, filteredPlaces]
  );
  const boundsKey = `${locKey}:${filteredPlaces.length}:${disasterFilter}:${categoryFilter}`;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#0B1B3B] text-white p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-elevated">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-[#5EEAD4]">
            {livePlaces.length > 0
              ? 'Live Hospitals, Police & Fire via Google Places · Shelters DEMO'
              : 'Find Your Nearest Safe Place · DEMO DATA'}
          </p>
          <h2 className="font-display text-2xl font-bold">
            Closest Suitable Locations near {location.name}
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Verified evacuation shelters are clearly distinguished from ordinary hospitals, police
            stations, and fire stations.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          {safestLocation && (
            <button
              type="button"
              onClick={() => onRouteToPlace({ name: safestLocation.name, lat: safestLocation.lat, lng: safestLocation.lng })}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] text-white text-xs sm:text-sm font-bold tracking-wide transition-colors cursor-pointer"
            >
              <Navigation className="w-4 h-4" />
              GET DIRECTIONS TO SAFEST AVAILABLE LOCATION
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {DISASTER_FILTERS.map((df) => (
            <button
              key={df.id}
              type="button"
              onClick={() => setDisasterFilter(df.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                disasterFilter === df.id
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {df.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | SafePlaceCategory)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0B1B3B] focus:border-[#1D4ED8] focus:outline-none"
            aria-label="Filter by facility category"
          >
            {CATEGORY_FILTERS.map((c) => (
              <option key={c} value={c}>
                {c === 'all' ? 'All facility categories' : c}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              void onRequestGps();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-[#0B1B3B] hover:bg-slate-50 cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5 text-[#1D4ED8]" />
            GPS
          </button>
          <button
            type="button"
            onClick={onOpenLocationPicker}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-[#0B1B3B] hover:bg-slate-50 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-slate-500" />
            Change area
          </button>
        </div>
      </div>

      {/* Map + Selected Facility List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-slate-200 shadow-elevated bg-[#E8EEF5] h-[440px]">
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
            <FitBoundsHelper pointsKey={boundsKey} points={boundsPoints} padding={45} />

            <AdvancedMarker position={{ lat: location.lat, lng: location.lng }} title="You are here">
              <div className="w-4 h-4 rounded-full bg-[#1D4ED8] border-[3px] border-white shadow-md" />
            </AdvancedMarker>

            {filteredPlaces.map((p) => {
              const isSelected = activePlace?.id === p.id;
              const bg = p.isVerifiedEvacuationShelter ? '#16A34A' : '#0B1B3B';
              return (
                <AdvancedMarker
                  key={p.id}
                  position={{ lat: p.lat, lng: p.lng }}
                  title={`${p.name} · ${p.distanceKm} km`}
                  onClick={() => setSelectedId(p.id)}
                >
                  <button
                    type="button"
                    aria-label={p.name}
                    className="rounded-lg border-2 border-white shadow-md cursor-pointer transition-transform hover:scale-110"
                    style={{
                      width: isSelected ? 24 : 18,
                      height: isSelected ? 24 : 18,
                      backgroundColor: bg,
                    }}
                  />
                </AdvancedMarker>
              );
            })}
          </GoogleMap>
        </div>

        <div className="lg:col-span-6 space-y-3 max-h-[520px] overflow-y-auto pr-1">
          {filteredPlaces.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
              No demonstration facilities match the selected filters. Try choosing &ldquo;All situations&rdquo;.
            </div>
          ) : (
            filteredPlaces.map((place) => {
              const isSelected = activePlace?.id === place.id;
              return (
                <article
                  key={place.id}
                  onClick={() => setSelectedId(place.id)}
                  className={`rounded-2xl bg-white border p-5 transition-all cursor-pointer space-y-2.5 ${
                    isSelected ? 'border-[#0F766E] shadow-elevated' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`font-semibold ${
                            place.isVerifiedEvacuationShelter ? 'text-[#15803D]' : 'text-[#0B1B3B]'
                          }`}
                        >
                          {place.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {place.isVerifiedEvacuationShelter
                            ? 'Verified evacuation shelter (Demo)'
                            : 'General facility — not an evacuation shelter'}
                        </span>
                      </p>
                      <h3 className="font-display text-base font-bold text-[#0B1B3B] mt-0.5 flex items-center gap-2">
                        {place.isVerifiedEvacuationShelter ? (
                          <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0" />
                        ) : (
                          <Building2 className="w-4 h-4 text-slate-500 shrink-0" />
                        )}
                        {place.name}
                      </h3>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#1D4ED8] tabular-nums shrink-0">
                      {place.distanceKm} km
                    </span>
                  </div>

                  <p className="text-xs text-slate-600">{place.address}</p>
                  <p className="text-xs text-slate-500">
                    <strong className="text-slate-700">Status:</strong> {place.operationalStatus}
                    <span className="mx-2" aria-hidden="true">·</span>
                    <strong className="text-slate-700">Contact:</strong> {place.contact}
                  </p>
                  <p className="text-xs text-slate-500">
                    Facilities: {place.facilities.join(' · ')}
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRouteToPlace({ name: place.name, lat: place.lat, lng: place.lng });
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF] cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      Plan Safer Route
                    </button>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&origin=${location.lat},${location.lng}&destination=${place.lat},${place.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-[#0B1B3B] text-xs font-semibold hover:bg-slate-50"
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-[#0F766E]" />
                      Google Maps
                    </a>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
