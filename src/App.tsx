import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { APIProvider } from '@vis.gl/react-google-maps';
import {
  CheckCircle2,
  PhoneCall,
  SignalLow,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  AdminAlertProposal,
  AirQualityData,
  AppPage,
  BuildingProfile,
  CheckInPreference,
  EmergencyContact,
  EmergencyFundState,
  FamilyCircle,
  PlannedJourney,
  QueuedOfflineReport,
  ResourceOffer,
  ResourceRequest,
  SavedSafeLocation,
  UserLocation,
  UserProfile,
  WeatherData,
} from './types/suraksha';
import {
  PRESET_LOCATIONS,
  fetchWeatherAndAQI,
  getDemoAlertsForLocation,
  getDemoHazardsForLocation,
  reverseGeocode,
} from './services/surakshaData';
import {
  loadEmergencyContacts,
  loadLastSnapshot,
  loadNotificationPrefs,
  loadQueuedReports,
  loadSavedSafeLocations,
  saveEmergencyContacts,
  saveLastSnapshot,
  saveNotificationPrefs,
  saveQueuedReports,
  saveSavedSafeLocations,
} from './services/phase2Storage';
import { phase3Storage } from './services/phase3Data';
import { phase4Storage } from './services/phase4Data';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LocationPickerModal } from './components/LocationPickerModal';
import { ProfileModal } from './components/ProfileModal';
import { EmergencySheet } from './components/EmergencySheet';
import { HomePage } from './pages/HomePage';
import { RiskMapPage } from './pages/RiskMapPage';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { EmergencyHelpPage } from './pages/EmergencyHelpPage';
import { FamilySafetyPage } from './pages/FamilySafetyPage';
import { CommunityPage } from './pages/CommunityPage';
import { BuildingPreparednessPage } from './pages/BuildingPreparednessPage';
import { EmergencyFundPage } from './pages/EmergencyFundPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AboutPage } from './pages/AboutPage';
import { useConnectivity } from './hooks/useConnectivity';
import { getGoogleMapsApiKey } from './services/googleMapsApi';
import { apiUrl } from './services/apiConfig';
import { requestNotificationPermission } from './services/androidPermissions';

const STORAGE_PROFILE_KEY = 'surakshasetu_profile_v1';
const STORAGE_LOCATION_KEY = 'surakshasetu_location_v1';

const DEFAULT_PROFILE: UserProfile = {
  name: 'Aarav',
  defaultCityId: 'mumbai',
  householdSize: '3',
  emergencyNote: '',
};

function loadSavedProfile(): UserProfile {
  try {
    const raw = window.localStorage.getItem(STORAGE_PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      name:
        typeof parsed.name === 'string' && parsed.name.trim()
          ? parsed.name.trim()
          : DEFAULT_PROFILE.name,
      defaultCityId: parsed.defaultCityId || DEFAULT_PROFILE.defaultCityId,
      householdSize: parsed.householdSize || DEFAULT_PROFILE.householdSize,
      emergencyNote: typeof parsed.emergencyNote === 'string' ? parsed.emergencyNote : '',
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function loadSavedLocation(defaultCityId: string): UserLocation {
  try {
    const raw = window.localStorage.getItem(STORAGE_LOCATION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserLocation;
      if (parsed && typeof parsed.lat === 'number' && typeof parsed.lng === 'number' && parsed.name) {
        return parsed;
      }
    }
  } catch {
    // Fallback to preset city
  }
  return PRESET_LOCATIONS.find((c) => c.id === defaultCityId) || PRESET_LOCATIONS[0];
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const pageHistoryRef = useRef<AppPage[]>([]);
  const [mapFocus, setMapFocus] = useState<'all' | 'low-risk' | 'checker' | 'safer-route' | 'safe-places'>('all');
  const [emergencyInitialTab, setEmergencyInitialTab] = useState<'sos' | 'alerts' | 'offline'>('sos');

  const [userProfile, setUserProfile] = useState<UserProfile>(() => loadSavedProfile());
  const [location, setLocation] = useState<UserLocation>(() =>
    loadSavedLocation(loadSavedProfile().defaultCityId)
  );

  // Phase 2 persistent client state
  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContact[]>(() =>
    loadEmergencyContacts()
  );
  const [notificationPrefs, setNotificationPrefs] = useState<CheckInPreference>(() =>
    loadNotificationPrefs()
  );
  const [safeLocations, setSafeLocations] = useState<SavedSafeLocation[]>(() =>
    loadSavedSafeLocations()
  );
  const [queuedReports, setQueuedReports] = useState<QueuedOfflineReport[]>(() =>
    loadQueuedReports()
  );

  // Phase 3 persistent client state
  const [schedules, setSchedules] = useState<PlannedJourney[]>(() => phase3Storage.loadSchedules());
  const [familyCircle, setFamilyCircle] = useState<FamilyCircle>(() =>
    phase3Storage.loadFamily(loadSavedLocation(loadSavedProfile().defaultCityId))
  );
  const [resourceOffers, setResourceOffers] = useState<ResourceOffer[]>(() =>
    phase3Storage.loadOffers(loadSavedLocation(loadSavedProfile().defaultCityId))
  );
  const [resourceRequests, setResourceRequests] = useState<ResourceRequest[]>(() =>
    phase3Storage.loadRequests()
  );

  // Phase 4 persistent client state & human-approved alerts
  const [building, setBuilding] = useState<BuildingProfile>(() => phase4Storage.loadBuilding());
  const [emergencyFund, setEmergencyFund] = useState<EmergencyFundState>(() =>
    phase4Storage.loadFund()
  );
  const [approvedAlerts, setApprovedAlerts] = useState<AdminAlertProposal[]>([]);

  const [weather, setWeather] = useState<WeatherData | null>(() => loadLastSnapshot()?.weather ?? null);
  const [airQuality, setAirQuality] = useState<AirQualityData | null>(
    () => loadLastSnapshot()?.airQuality ?? null
  );
  const [lastSnapshotTime, setLastSnapshotTime] = useState<string | null>(() => {
    const iso = loadLastSnapshot()?.savedAtIso;
    return iso ? new Date(iso).toLocaleString() : null;
  });

  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);

  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [safeToast, setSafeToast] = useState<string | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  const mapsApiKey = getGoogleMapsApiKey();

  useEffect(() => {
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const {
    mode: connectivityMode,
    isLowInternet,
    isOffline,
    manualLowInternet,
    toggleManualLowInternet,
  } = useConnectivity();

  const hazards = useMemo(() => getDemoHazardsForLocation(location), [location]);
  const alerts = useMemo(() => getDemoAlertsForLocation(location), [location]);

  // Apply lightweight styling flag on root HTML for Low Internet Mode
  useEffect(() => {
    document.documentElement.dataset.lowInternet = isLowInternet ? 'true' : 'false';
  }, [isLowInternet]);

  const loadEnvironmentalData = useCallback(
    async (target: UserLocation) => {
      if (!navigator.onLine) {
        setIsLoadingData(false);
        return;
      }
      setIsLoadingData(true);
      setDataError(null);
      try {
        const result = await fetchWeatherAndAQI(target);
        setWeather(result.weather);
        setAirQuality(result.airQuality);
        saveLastSnapshot(target, result.weather, result.airQuality);
        setLastSnapshotTime(new Date().toLocaleString());
      } catch {
        setDataError(
          'Could not refresh environmental readings. Showing cached or demonstration values.'
        );
      } finally {
        setIsLoadingData(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadEnvironmentalData(location);
  }, [location, loadEnvironmentalData]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_LOCATION_KEY, JSON.stringify(location));
    } catch {
      // Ignore storage quota issues
    }
  }, [location]);

  const handleUpdateContacts = (next: EmergencyContact[]) => {
    setEmergencyContacts(next);
    saveEmergencyContacts(next);
  };

  const handleUpdatePrefs = (next: CheckInPreference) => {
    const enablingAlerts = next.inWebsiteAlerts && !notificationPrefs.inWebsiteAlerts;
    setNotificationPrefs(next);
    saveNotificationPrefs(next);
    // Request POST_NOTIFICATIONS strictly when the user explicitly opts in
    if (enablingAlerts) {
      void requestNotificationPermission();
    }
  };

  const handleUpdateSafeLocations = (next: SavedSafeLocation[]) => {
    setSafeLocations(next);
    saveSavedSafeLocations(next);
  };

  const handleUpdateQueuedReports = (next: QueuedOfflineReport[]) => {
    setQueuedReports(next);
    saveQueuedReports(next);
  };

  const handleUpdateSchedules = (next: PlannedJourney[]) => {
    setSchedules(next);
    phase3Storage.saveSchedules(next);
  };

  const handleUpdateFamily = (next: FamilyCircle) => {
    setFamilyCircle(next);
    phase3Storage.saveFamily(next);
  };

  const handleUpdateOffers = (next: ResourceOffer[]) => {
    setResourceOffers(next);
    phase3Storage.saveOffers(next);
  };

  const handleUpdateRequests = (next: ResourceRequest[]) => {
    setResourceRequests(next);
    phase3Storage.saveRequests(next);
  };

  const handleUpdateBuilding = (next: BuildingProfile) => {
    setBuilding(next);
    phase4Storage.saveBuilding(next);
  };

  const handleUpdateFund = (next: EmergencyFundState) => {
    setEmergencyFund(next);
    phase4Storage.saveFund(next);
  };

  const refreshApprovedAlerts = useCallback(async () => {
    if (!navigator.onLine) return;
    try {
      const res = await fetch(apiUrl('/api/alerts/approved'));
      if (!res.ok) return;
      const data = (await res.json()) as { alerts?: AdminAlertProposal[] };
      if (Array.isArray(data.alerts)) {
        setApprovedAlerts(data.alerts);
      }
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    void refreshApprovedAlerts();
  }, [currentPage, refreshApprovedAlerts]);

  const handleSaveProfile = (next: UserProfile) => {
    setUserProfile(next);
    try {
      window.localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
    if (next.defaultCityId !== userProfile.defaultCityId) {
      const foundCity = PRESET_LOCATIONS.find((c) => c.id === next.defaultCityId);
      if (foundCity) setLocation(foundCity);
    }
  };

  const handleRequestGps = useCallback(async () => {
    setGpsError(null);
    if (!('geolocation' in navigator)) {
      setGpsError(
        'Geolocation is not supported by this browser. Please select your city manually.'
      );
      return;
    }

    setIsDetectingGps(true);
    await new Promise<void>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const resolved = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
            setLocation(resolved);
            setLocationPickerOpen(false);
          } catch {
            setLocation({
              id: `gps-${Date.now()}`,
              name: 'Detected Location',
              region: 'GPS Coordinates',
              country: '',
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              isGpsDetected: true,
            });
            setLocationPickerOpen(false);
          } finally {
            setIsDetectingGps(false);
            resolve();
          }
        },
        (err) => {
          setIsDetectingGps(false);
          if (err.code === err.PERMISSION_DENIED) {
            setGpsError(
              'Location permission was declined. You can search for your city or locality manually instead.'
            );
          } else {
            setGpsError(
              'Unable to determine your GPS position right now. Please choose your locality manually.'
            );
          }
          resolve();
        },
        { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 }
      );
    });
  }, []);

  const handleNavigate = useCallback(
    (page: AppPage, options?: { filter?: 'all' | 'low-risk' | 'checker' | 'safer-route' | 'safe-places' }) => {
      if (page !== currentPage) {
        pageHistoryRef.current.push(currentPage);
        if (pageHistoryRef.current.length > 25) {
          pageHistoryRef.current.shift();
        }
        try {
          window.history.pushState({ surakshaPage: page }, '', `#${page}`);
        } catch {
          // Ignore sandboxed history restrictions
        }
      }
      setCurrentPage(page);
      if (page === 'risk-map') {
        setMapFocus(options?.filter ?? 'all');
      }
      if (page === 'emergency-help') {
        setEmergencyInitialTab('sos');
      }
      if (!(page === 'risk-map' && options?.filter === 'checker')) {
        window.scrollTo({ top: 0, behavior: isLowInternet ? 'auto' : 'smooth' });
      }
    },
    [currentPage, isLowInternet]
  );

  // Android browser / gesture back navigation via History API
  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      if (locationPickerOpen) {
        setLocationPickerOpen(false);
        return;
      }
      if (profileOpen) {
        setProfileOpen(false);
        return;
      }
      if (emergencyOpen) {
        setEmergencyOpen(false);
        return;
      }
      const statePage = (event.state as { surakshaPage?: AppPage } | null)?.surakshaPage;
      if (statePage) {
        setCurrentPage(statePage);
        return;
      }
      const previous = pageHistoryRef.current.pop();
      setCurrentPage(previous ?? 'home');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [emergencyOpen, locationPickerOpen, profileOpen]);

  // Native Android hardware back button handling inside Capacitor wrapper
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let handlePromise: ReturnType<typeof CapApp.addListener> | null = null;
    try {
      handlePromise = CapApp.addListener('backButton', () => {
        if (locationPickerOpen) {
          setLocationPickerOpen(false);
          return;
        }
        if (profileOpen) {
          setProfileOpen(false);
          return;
        }
        if (emergencyOpen) {
          setEmergencyOpen(false);
          return;
        }
        const previous = pageHistoryRef.current.pop();
        if (previous) {
          setCurrentPage(previous);
          return;
        }
        if (currentPage !== 'home') {
          setCurrentPage('home');
          return;
        }
        void CapApp.exitApp();
      });
    } catch {
      // Non-native fallback
    }
    return () => {
      if (handlePromise) {
        void handlePromise.then((h) => h.remove()).catch(() => {});
      }
    };
  }, [currentPage, emergencyOpen, locationPickerOpen, profileOpen]);

  const handleMarkSafe = useCallback(() => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setFamilyCircle((prev) => {
      const next: FamilyCircle = { ...prev, yourSafetyStatus: 'safe' };
      phase3Storage.saveFamily(next);
      return next;
    });
    setSafeToast(
      `Check-in saved at ${time} for ${location.name} and updated inside your Family Safety Circle.`
    );
  }, [location.name]);

  useEffect(() => {
    if (!safeToast) return;
    const t = window.setTimeout(() => setSafeToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [safeToast]);

  return (
    <APIProvider
      apiKey={mapsApiKey}
      language="en"
      region="IN"
      libraries={['marker', 'routes', 'places']}
    >
    <div className="min-h-screen flex flex-col bg-[#FDF2F6] text-[#0F172A]">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        userProfile={userProfile}
        onOpenProfile={() => setProfileOpen(true)}
      />

      {/* Quiet Connectivity Status Bar (Online / Low Internet Mode / Offline Mode) */}
      <div
        className={`border-b text-xs transition-colors ${
          isOffline
            ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
            : isLowInternet
            ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
            : 'bg-white border-slate-200/70 text-slate-600'
        }`}
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {isOffline ? (
              <>
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
                <span className="font-bold">YOU ARE CURRENTLY OFFLINE.</span>
                <span className="hidden sm:inline">
                  Saved contacts, safe places &amp; guides remain available.
                </span>
              </>
            ) : isLowInternet ? (
              <>
                <SignalLow className="w-3.5 h-3.5 shrink-0" />
                <span className="font-bold">Low Internet Mode Activated.</span>
                <span className="hidden sm:inline">
                  Lightweight experience active — animations reduced and saved data prioritised.
                </span>
              </>
            ) : (
              <>
                <Wifi className="w-3.5 h-3.5 text-[#7F416F] shrink-0" />
                <span>Connected · All modules ready</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {(isOffline || isLowInternet) && (
              <button
                type="button"
                onClick={() => {
                  setEmergencyInitialTab(isOffline ? 'offline' : 'sos');
                  setCurrentPage('emergency-help');
                }}
                className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
              >
                <PhoneCall className="w-3 h-3" />
                {isOffline ? 'Open Offline Hub' : 'Emergency Contacts'}
              </button>
            )}

            {!isOffline && (
              <button
                type="button"
                onClick={toggleManualLowInternet}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  manualLowInternet
                    ? 'bg-[#3A2859] text-white border-[#3A2859]'
                    : 'bg-[#F7EBF3] text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {manualLowInternet ? 'Exit Low Data Mode' : 'Low Data Mode'}
              </button>
            )}
          </div>
        </div>
      </div>

      <main className="flex-1 w-full">
        {currentPage === 'home' && (
          <HomePage
            userProfile={userProfile}
            location={location}
            weather={weather}
            airQuality={airQuality}
            alerts={alerts}
            hazards={hazards}
            isLoadingData={isLoadingData}
            dataError={dataError}
            onRetryData={() => {
              void loadEnvironmentalData(location);
            }}
            onOpenLocationPicker={() => setLocationPickerOpen(true)}
            onRequestGps={handleRequestGps}
            isDetectingGps={isDetectingGps}
            onNavigate={handleNavigate}
            onMarkSafe={handleMarkSafe}
            onOpenEmergencySheet={() => setEmergencyOpen(true)}
            notificationPrefs={notificationPrefs}
            onChangePrefs={handleUpdatePrefs}
            approvedAlerts={approvedAlerts}
          />
        )}

        {currentPage === 'risk-map' && (
          <RiskMapPage
            location={location}
            hazards={hazards}
            schedules={schedules}
            onChangeSchedules={handleUpdateSchedules}
            onOpenLocationPicker={() => setLocationPickerOpen(true)}
            onRequestGps={handleRequestGps}
            isDetectingGps={isDetectingGps}
            gpsError={gpsError}
            initialFocus={mapFocus}
            onClearFocus={() => setMapFocus('all')}
          />
        )}

        {currentPage === 'ai-assistant' && (
          <AIAssistantPage
            location={location}
            weather={weather}
            airQuality={airQuality}
            hazards={hazards}
            emergencyContacts={emergencyContacts}
            isOffline={isOffline}
            onOpenLocationPicker={() => setLocationPickerOpen(true)}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'emergency-help' && (
          <EmergencyHelpPage
            location={location}
            weather={weather}
            airQuality={airQuality}
            hazards={hazards}
            emergencyContacts={emergencyContacts}
            onChangeContacts={handleUpdateContacts}
            notificationPrefs={notificationPrefs}
            onChangePrefs={handleUpdatePrefs}
            safeLocations={safeLocations}
            onChangeSafeLocations={handleUpdateSafeLocations}
            queuedReports={queuedReports}
            onChangeQueuedReports={handleUpdateQueuedReports}
            lastSnapshotTime={lastSnapshotTime}
            isOffline={connectivityMode === 'offline'}
            isLowInternet={connectivityMode === 'low'}
            onRequestGps={handleRequestGps}
            initialTab={emergencyInitialTab}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'family-safety' && (
          <FamilySafetyPage
            location={location}
            hazards={hazards}
            circle={familyCircle}
            onChangeCircle={handleUpdateFamily}
            userName={userProfile.name}
            onNavigate={handleNavigate}
            onOpenEmergencySheet={() => setEmergencyOpen(true)}
          />
        )}

        {currentPage === 'community' && (
          <CommunityPage
            location={location}
            userName={userProfile.name}
            offers={resourceOffers}
            onChangeOffers={handleUpdateOffers}
            requests={resourceRequests}
            onChangeRequests={handleUpdateRequests}
            isOffline={isOffline}
          />
        )}

        {currentPage === 'building-preparedness' && (
          <BuildingPreparednessPage
            building={building}
            onChangeBuilding={handleUpdateBuilding}
            onNotify={(msg) => setSafeToast(msg)}
            userName={userProfile.name}
          />
        )}

        {currentPage === 'emergency-fund' && (
          <EmergencyFundPage
            fund={emergencyFund}
            onChangeFund={handleUpdateFund}
            onNotify={(msg) => setSafeToast(msg)}
          />
        )}

        {currentPage === 'admin' && (
          <AdminDashboardPage
            building={building}
            resourceRequests={resourceRequests}
            onNotify={(msg) => {
              setSafeToast(msg);
              void refreshApprovedAlerts();
            }}
            userName={userProfile.name}
          />
        )}

        {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} />}
      </main>

      <Footer onNavigate={handleNavigate} />

      <LocationPickerModal
        open={locationPickerOpen}
        onClose={() => setLocationPickerOpen(false)}
        currentLocation={location}
        onSelectLocation={(loc) => {
          setGpsError(null);
          setLocation(loc);
        }}
        onRequestGps={handleRequestGps}
        isDetectingGps={isDetectingGps}
        gpsError={gpsError}
      />

      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        profile={userProfile}
        onSaveProfile={handleSaveProfile}
      />

      <EmergencySheet
        open={emergencyOpen}
        onClose={() => setEmergencyOpen(false)}
        onNavigate={handleNavigate}
        emergencyContacts={emergencyContacts}
      />

      {safeToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-2xl bg-[#3A2859] text-white shadow-elevated px-4 py-3.5 flex items-start gap-3 border border-white/10"
        >
          <CheckCircle2 className="w-5 h-5 text-[#F4CBE0] shrink-0 mt-0.5" />
          <p className="text-xs leading-relaxed flex-1">{safeToast}</p>
          <button
            type="button"
            onClick={() => setSafeToast(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
            aria-label="Dismiss message"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
    </APIProvider>
  );
}
