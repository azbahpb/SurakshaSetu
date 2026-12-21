import React, { useEffect, useState } from 'react';
import { LocateFixed, MapPin, Search, X, Loader2 } from 'lucide-react';
import type { UserLocation } from '../types/suraksha';
import { PRESET_LOCATIONS, searchLocations } from '../services/surakshaData';

interface LocationPickerModalProps {
  open: boolean;
  onClose: () => void;
  currentLocation: UserLocation;
  onSelectLocation: (loc: UserLocation) => void;
  onRequestGps: () => Promise<void>;
  isDetectingGps: boolean;
  gpsError: string | null;
}

export const LocationPickerModal: React.FC<LocationPickerModalProps> = ({
  open,
  onClose,
  currentLocation,
  onSelectLocation,
  onRequestGps,
  isDetectingGps,
  gpsError,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserLocation[]>(PRESET_LOCATIONS);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(PRESET_LOCATIONS);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearching(true);
      const found = await searchLocations(trimmed);
      setResults(found);
      setSearching(false);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#291C3E]/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-elevated overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 id="location-modal-title" className="font-display text-lg font-semibold text-[#3A2859]">
              Select your location
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Weather, air quality, and nearby risk distances adapt to this area.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            aria-label="Close location picker"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <button
            type="button"
            onClick={async () => {
              await onRequestGps();
            }}
            disabled={isDetectingGps}
            className="w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-[#3A2859] text-white text-sm font-medium hover:bg-[#4C3572] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isDetectingGps ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LocateFixed className="w-4 h-4 text-[#F4CBE0]" />
            )}
            <span>{isDetectingGps ? 'Detecting GPS location...' : 'Use my current GPS location'}</span>
          </button>

          {gpsError && (
            <p className="text-xs text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3.5 py-2.5 leading-relaxed">
              {gpsError}
            </p>
          )}

          <div>
            <label htmlFor="location-search-input" className="sr-only">
              Search city or locality
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="location-search-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any city, district, or locality..."
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#7652BA] focus:outline-none"
              />
              {searching && (
                <Loader2 className="w-4 h-4 text-[#7652BA] animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
              )}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500 mb-2.5">
              {query.trim() ? 'Matching locations' : 'Quick-select cities'}
            </p>
            {results.length === 0 && !searching ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No locations matched &ldquo;{query}&rdquo;. Try a nearby city name.
              </p>
            ) : (
              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {results.map((loc) => {
                  const isActive =
                    Math.abs(loc.lat - currentLocation.lat) < 0.005 &&
                    Math.abs(loc.lng - currentLocation.lng) < 0.005;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        onSelectLocation(loc);
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                        isActive ? 'bg-[#F3EEFC]' : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <MapPin
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[#7652BA]' : 'text-slate-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#3A2859] truncate">
                            {loc.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {[loc.region, loc.country].filter(Boolean).join(', ')}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                        {loc.lat.toFixed(2)}, {loc.lng.toFixed(2)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
