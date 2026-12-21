import type {
  AirQualityData,
  CheckInPreference,
  EmergencyContact,
  QueuedOfflineReport,
  SavedSafeLocation,
  UserLocation,
  WeatherData,
} from '../types/suraksha';

const KEYS = {
  contacts: 'surakshasetu_emergency_contacts_v1',
  prefs: 'surakshasetu_notification_prefs_v1',
  safeLocations: 'surakshasetu_safe_locations_v1',
  queuedReports: 'surakshasetu_offline_reports_v1',
  manualLowInternet: 'surakshasetu_low_internet_manual_v1',
  lastSnapshot: 'surakshasetu_last_snapshot_v1',
};

export const DEFAULT_PREFS: CheckInPreference = {
  morningSummary: true,
  inWebsiteAlerts: true,
  pushNotifications: false,
  smsAlerts: false,
};

export const DEFAULT_SAFE_LOCATIONS: SavedSafeLocation[] = [
  {
    id: 'safe-hub-1',
    name: 'Civic Community Hall & Library (Demo Hub)',
    category: 'Elevated Shelter Reference',
    note: 'Example pre-saved reference landmark. Confirm open shelter status with local authorities.',
    savedAt: 'Saved locally',
  },
  {
    id: 'safe-hub-2',
    name: 'District Government Hospital (Demo Reference)',
    category: 'Medical Care',
    note: 'Example hospital entry available offline. Save your nearest local hospital address here.',
    savedAt: 'Saved locally',
  },
];

export const PREPAREDNESS_GUIDES = [
  {
    id: 'guide-flood',
    title: 'Flood & Waterlogging Safety',
    steps: [
      'Avoid walking or driving through moving or standing water.',
      'Move essential medicines, documents, and chargers to higher shelves.',
      'Switch off main electrical supply only if safely accessible and water rises indoors.',
      'Keep drinking water stored in clean covered containers.',
    ],
  },
  {
    id: 'guide-heat',
    title: 'Heatwave Precautions',
    steps: [
      'Stay indoors during peak afternoon hours (12:00 – 16:00) whenever possible.',
      'Sip water or ORS regularly even before feeling thirsty.',
      'Check on elderly family members, children, and neighbours living alone.',
      'Seek medical help immediately if dizziness, confusion, or fainting occurs.',
    ],
  },
  {
    id: 'guide-aqi',
    title: 'Poor Air Quality Protection',
    steps: [
      'Wear a well-fitted N95/KN95 mask outdoors when AQI crosses 150.',
      'Keep doors and windows closed during heavy evening haze or traffic dust.',
      'Reduce strenuous outdoor exercise for children and older adults.',
    ],
  },
  {
    id: 'guide-storm',
    title: 'Severe Weather & Power Cuts',
    steps: [
      'Keep phones charged and store a small torch with spare batteries.',
      'Secure loose balcony items and avoid parking under old trees or hoardings.',
      'Keep national emergency numbers (112, 108, 101, 1078) written on paper too.',
    ],
  },
];

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or restricted mode
  }
}

export function loadEmergencyContacts(): EmergencyContact[] {
  return safeRead<EmergencyContact[]>(KEYS.contacts, []);
}

export function saveEmergencyContacts(contacts: EmergencyContact[]): void {
  safeWrite(KEYS.contacts, contacts);
}

export function loadNotificationPrefs(): CheckInPreference {
  return safeRead<CheckInPreference>(KEYS.prefs, DEFAULT_PREFS);
}

export function saveNotificationPrefs(prefs: CheckInPreference): void {
  safeWrite(KEYS.prefs, prefs);
}

export function loadSavedSafeLocations(): SavedSafeLocation[] {
  return safeRead<SavedSafeLocation[]>(KEYS.safeLocations, DEFAULT_SAFE_LOCATIONS);
}

export function saveSavedSafeLocations(items: SavedSafeLocation[]): void {
  safeWrite(KEYS.safeLocations, items);
}

export function loadQueuedReports(): QueuedOfflineReport[] {
  return safeRead<QueuedOfflineReport[]>(KEYS.queuedReports, []);
}

export function saveQueuedReports(items: QueuedOfflineReport[]): void {
  safeWrite(KEYS.queuedReports, items);
}

export function loadManualLowInternet(): boolean {
  return safeRead<boolean>(KEYS.manualLowInternet, false);
}

export function saveManualLowInternet(enabled: boolean): void {
  safeWrite(KEYS.manualLowInternet, enabled);
}

export interface EnvironmentalSnapshot {
  locationName: string;
  weather: WeatherData | null;
  airQuality: AirQualityData | null;
  savedAtIso: string;
}

export function saveLastSnapshot(
  location: UserLocation,
  weather: WeatherData | null,
  airQuality: AirQualityData | null
): void {
  if (!weather && !airQuality) return;
  const snap: EnvironmentalSnapshot = {
    locationName: location.name,
    weather,
    airQuality,
    savedAtIso: new Date().toISOString(),
  };
  safeWrite(KEYS.lastSnapshot, snap);
}

export function loadLastSnapshot(): EnvironmentalSnapshot | null {
  return safeRead<EnvironmentalSnapshot | null>(KEYS.lastSnapshot, null);
}
