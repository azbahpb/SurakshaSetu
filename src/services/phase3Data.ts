import type {
  FamilyCircle,
  HazardReport,
  HazardType,
  PlannedJourney,
  ResourceCategory,
  ResourceOffer,
  ResourceRequest,
  SafePlace,
  UserLocation,
} from '../types/suraksha';
import { haversineKm } from './surakshaData';

export const RESOURCE_CATEGORIES: ResourceCategory[] = [
  'Drinking water',
  'Food',
  'Medicines',
  'Mobile chargers',
  'Power banks',
  'Electricity or lighting support',
  'Blankets',
  'Clothing',
  'Basic emergency supplies',
  'Other assistance',
];

/**
 * Computes a realistic original direct path and hazard-avoiding alternative detour
 * path using Risk Map hazard zones around the user's location.
 * Clearly notes that real turn-by-turn road closures require a live routing backend.
 */
export function analyzeSaferRoute(params: {
  start: { name: string; lat: number; lng: number };
  dest: { name: string; lat: number; lng: number };
  stops: Array<{ id: string; label: string }>;
  date: string;
  departureTime: string;
  hazards: HazardReport[];
}): PlannedJourney {
  const { start, dest, stops, date, departureTime, hazards } = params;

  const midLat = (start.lat + dest.lat) / 2;
  const midLng = (start.lng + dest.lng) / 2;

  // Original path curves slightly straight from start to dest
  const originalPath: Array<[number, number]> = [
    [start.lat, start.lng],
    [start.lat + (dest.lat - start.lat) * 0.35, start.lng + (dest.lng - start.lng) * 0.35],
    [midLat, midLng],
    [start.lat + (dest.lat - start.lat) * 0.68, start.lng + (dest.lng - start.lng) * 0.68],
    [dest.lat, dest.lng],
  ];

  // Check proximity of hazards to original route sample points
  const hazardsAlongRoute = hazards.filter((h) => {
    if (h.riskLevel === 'low') return false;
    return originalPath.some(([pLat, pLng]) => haversineKm(pLat, pLng, h.lat, h.lng) <= 1.65);
  });

  const hasHighRisk = hazardsAlongRoute.some((h) => h.riskLevel === 'high');
  const riskLevel = hasHighRisk ? 'high' : hazardsAlongRoute.length > 0 ? 'moderate' : 'low';

  // Compute perpendicular offset vector away from nearest hazard cluster for the safer detour
  const dx = dest.lng - start.lng;
  const dy = dest.lat - start.lat;
  const len = Math.hypot(dx, dy) || 0.02;
  const perpLat = -dx / len;
  const perpLng = dy / len;

  // Pick detour side away from the closest hazard
  let sign = 1;
  if (hazardsAlongRoute[0]) {
    const h = hazardsAlongRoute[0];
    const dPos = haversineKm(midLat + perpLat * 0.015, midLng + perpLng * 0.015, h.lat, h.lng);
    const dNeg = haversineKm(midLat - perpLat * 0.015, midLng - perpLng * 0.015, h.lat, h.lng);
    sign = dPos >= dNeg ? 1 : -1;
  }

  const offset = hazardsAlongRoute.length > 0 ? 0.018 : 0.004;
  const saferPath: Array<[number, number]> = [
    [start.lat, start.lng],
    [
      start.lat + dy * 0.3 + perpLat * offset * 0.85 * sign,
      start.lng + dx * 0.3 + perpLng * offset * 0.85 * sign,
    ],
    [midLat + perpLat * offset * sign, midLng + perpLng * offset * sign],
    [
      start.lat + dy * 0.72 + perpLat * offset * 0.8 * sign,
      start.lng + dx * 0.72 + perpLng * offset * 0.8 * sign,
    ],
    [dest.lat, dest.lng],
  ];

  const baseDist = Math.max(0.8, Math.round(haversineKm(start.lat, start.lng, dest.lat, dest.lng) * 1.25 * 10) / 10);
  const saferDist = Math.round((baseDist + (hazardsAlongRoute.length > 0 ? 1.4 : 0.1)) * 10) / 10;

  const estMinutes = Math.max(6, Math.round(baseDist * 3.4));
  const saferEstMinutes = Math.max(7, Math.round(saferDist * 3.1));

  const primaryHazard = hazardsAlongRoute[0];
  let reasonText =
    'No major mapped demonstration hazards overlap this direct path, though you should remain attentive to live ground conditions.';
  if (primaryHazard) {
    reasonText = `Your planned route passes near an area with ${primaryHazard.shortLabel.toLowerCase()} (${primaryHazard.areaName}). An alternative route is available that curves around the affected zone.`;
  }

  const hourNum = Number((departureTime || '16:00').split(':')[0]);
  const conditionChangedAlert =
    hourNum >= 12 && hourNum <= 18 && hazardsAlongRoute.length > 0
      ? `Weather conditions may change near your ${departureTime} journey to ${dest.name}. Please review your travel route before departing.`
      : undefined;

  return {
    id: `route-${Date.now()}`,
    startName: start.name,
    startLat: start.lat,
    startLng: start.lng,
    destName: dest.name,
    destLat: dest.lat,
    destLng: dest.lng,
    stops,
    date,
    departureTime,
    originalPath,
    saferPath,
    distanceKm: baseDist,
    saferDistanceKm: saferDist,
    estMinutes,
    saferEstMinutes,
    riskLevel,
    hazardsAlongRoute,
    reasonText,
    conditionChangedAlert,
  };
}

/**
 * Generates clearly labelled DEMO Safe Places around the active location.
 * Strictly separates designated/verified evacuation shelters from ordinary
 * hospitals, police stations, and fire stations.
 */
export function getDemoSafePlacesForLocation(location: UserLocation): SafePlace[] {
  const raw: Array<Omit<SafePlace, 'id' | 'lat' | 'lng' | 'distanceKm'> & { dLat: number; dLng: number; suffix: string }> = [
    {
      suffix: 'shelter-1',
      name: 'Civic High School Evacuation Hall',
      category: 'Evacuation centre',
      isVerifiedEvacuationShelter: true,
      address: `Elevated Sector A, near ${location.name}`,
      dLat: 0.011,
      dLng: -0.021,
      contact: 'Local Helpline: 1078 (Sample)',
      facilities: ['Elevated floor', 'Drinking water', 'Backup lighting', 'Wheelchair ramp'],
      operationalStatus: 'Open (Demo)',
      suitableFor: ['flood', 'severe-weather', 'heatwave', 'other'],
      floodSafeElevation: true,
      coolingAvailable: true,
      sourceLabel: 'DEMO DATA · Civic Shelter Registry Preview',
      isDemoData: true,
    },
    {
      suffix: 'relief-1',
      name: 'Lakeside Community Relief Centre',
      category: 'Relief centre',
      isVerifiedEvacuationShelter: true,
      address: `Community Avenue, ${location.name}`,
      dLat: -0.007,
      dLng: -0.013,
      contact: 'Desk: 1077 (District Control Sample)',
      facilities: ['Drinking water', 'Cooling fans', 'First aid desk', 'Charging points'],
      operationalStatus: 'Open (Demo)',
      suitableFor: ['heatwave', 'air-pollution', 'drought', 'flood', 'other'],
      floodSafeElevation: true,
      coolingAvailable: true,
      sourceLabel: 'DEMO DATA · Municipal Relief Directory',
      isDemoData: true,
    },
    {
      suffix: 'hospital-1',
      name: 'City General Hospital',
      category: 'Hospital',
      isVerifiedEvacuationShelter: false,
      address: `Central Medical Road, ${location.name}`,
      dLat: 0.006,
      dLng: 0.015,
      contact: 'Emergency Ambulance: 108',
      facilities: ['24x7 Emergency ward', 'Air-conditioned waiting area', 'Oxygen & triage'],
      operationalStatus: 'Open (Demo)',
      suitableFor: ['heatwave', 'air-pollution', 'other', 'severe-weather'],
      floodSafeElevation: true,
      coolingAvailable: true,
      sourceLabel: 'DEMO DATA · Medical Facility (Not a shelter)',
      isDemoData: true,
    },
    {
      suffix: 'police-1',
      name: 'Central Police Station',
      category: 'Police station',
      isVerifiedEvacuationShelter: false,
      address: `Civic Square, ${location.name}`,
      dLat: -0.012,
      dLng: 0.008,
      contact: 'Emergency: 112',
      facilities: ['Assistance desk', 'Radio communication', 'Emergency coordination'],
      operationalStatus: 'Open (Demo)',
      suitableFor: ['other', 'severe-weather'],
      floodSafeElevation: true,
      coolingAvailable: false,
      sourceLabel: 'DEMO DATA · Law Enforcement (Not a shelter)',
      isDemoData: true,
    },
    {
      suffix: 'fire-1',
      name: 'West Ward Fire & Rescue Station',
      category: 'Fire station',
      isVerifiedEvacuationShelter: false,
      address: `West Arterial Road, ${location.name}`,
      dLat: 0.022,
      dLng: -0.006,
      contact: 'Fire & Rescue: 101',
      facilities: ['Rescue equipment', 'First response team', 'Emergency lighting'],
      operationalStatus: 'Open (Demo)',
      suitableFor: ['severe-weather', 'flood', 'other'],
      floodSafeElevation: true,
      coolingAvailable: false,
      sourceLabel: 'DEMO DATA · Rescue Station (Not a shelter)',
      isDemoData: true,
    },
    {
      suffix: 'shelter-2',
      name: 'Municipal Indoor Sports Cooling Hub',
      category: 'Emergency shelter',
      isVerifiedEvacuationShelter: true,
      address: `Parkview Complex, ${location.name}`,
      dLat: 0.014,
      dLng: 0.021,
      contact: 'Civic Helpline: 1078 (Sample)',
      facilities: ['Air cooling', 'Drinking water', 'Rest seating', 'Accessible entry'],
      operationalStatus: 'Limited Capacity (Demo)',
      suitableFor: ['heatwave', 'air-pollution', 'severe-weather'],
      floodSafeElevation: false,
      coolingAvailable: true,
      sourceLabel: 'DEMO DATA · Designated Cooling Hub Preview',
      isDemoData: true,
    },
  ];

  return raw
    .map((item) => {
      const lat = location.lat + item.dLat;
      const lng = location.lng + item.dLng;
      return {
        id: `${location.id}-${item.suffix}`,
        name: item.name,
        category: item.category,
        isVerifiedEvacuationShelter: item.isVerifiedEvacuationShelter,
        address: item.address,
        lat,
        lng,
        distanceKm: haversineKm(location.lat, location.lng, lat, lng),
        contact: item.contact,
        facilities: item.facilities,
        operationalStatus: item.operationalStatus,
        suitableFor: item.suitableFor,
        floodSafeElevation: item.floodSafeElevation,
        coolingAvailable: item.coolingAvailable,
        sourceLabel: item.sourceLabel,
        isDemoData: item.isDemoData,
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export function createInitialFamilyCircle(location: UserLocation): FamilyCircle {
  return {
    name: 'Home Safety Circle',
    inviteCode: 'SETU-4821',
    yourSharingStatus: 'paused',
    yourSafetyStatus: 'safe',
    members: [
      {
        id: 'fm-father',
        name: 'Ramesh (Demo)',
        relationship: 'Father',
        inviteStatus: 'accepted',
        sharingStatus: 'live',
        locationFreshness: 'live',
        safetyStatus: 'safe',
        lat: location.lat + 0.014,
        lng: location.lng - 0.011,
        areaName: `North Transit Sector, ${location.name}`,
        lastUpdated: '3 min ago',
        statusNote: 'Reaching home via elevated road.',
        isDemoData: true,
      },
      {
        id: 'fm-sister',
        name: 'Priya (Demo)',
        relationship: 'Sister',
        inviteStatus: 'accepted',
        sharingStatus: 'live',
        locationFreshness: 'outdated',
        safetyStatus: 'unknown',
        lat: location.lat - 0.006,
        lng: location.lng + 0.016,
        areaName: `Central Market, ${location.name}`,
        lastUpdated: '48 min ago (last known)',
        statusNote: 'No recent update yet.',
        isDemoData: true,
      },
      {
        id: 'fm-mother',
        name: 'Sunita (Demo)',
        relationship: 'Mother',
        inviteStatus: 'accepted',
        sharingStatus: 'stopped',
        locationFreshness: 'unavailable',
        safetyStatus: 'safe',
        statusNote: 'Marked I am safe. Location sharing is turned off.',
        isDemoData: true,
      },
      {
        id: 'fm-invite-in',
        name: 'Vikram (Demo Invite)',
        relationship: 'Uncle',
        inviteStatus: 'pending-received',
        sharingStatus: 'stopped',
        locationFreshness: 'unavailable',
        safetyStatus: 'unknown',
        isDemoData: true,
      },
    ],
  };
}

export function getDemoResourceOffers(location: UserLocation): ResourceOffer[] {
  const templates = [
    {
      suffix: 'off-water',
      providerName: 'Ananya K. (Demo)',
      category: 'Drinking water' as ResourceCategory,
      itemName: 'Sealed 20L drinking water cans',
      quantity: '4 cans available',
      areaName: `West Colony, ${location.name}`,
      dLat: 0.008,
      dLng: -0.01,
      availability: 'Today until 20:00',
      contactPreference: 'In-app message only' as const,
      validUntil: 'Valid for 8 hours',
      verifiedSource: 'Verified volunteer (Demo)' as const,
    },
    {
      suffix: 'off-power',
      providerName: 'Rohan M. (Demo)',
      category: 'Power banks' as ResourceCategory,
      itemName: 'Charged 20,000mAh power banks & USB cables',
      quantity: '3 units available',
      areaName: `Central Avenue, ${location.name}`,
      dLat: -0.005,
      dLng: 0.009,
      availability: 'Available now',
      contactPreference: 'In-app message only' as const,
      validUntil: 'Valid until tomorrow 09:00',
      verifiedSource: 'Community submitted' as const,
    },
    {
      suffix: 'off-food',
      providerName: 'Seva Kitchen Group (Demo)',
      category: 'Food' as ResourceCategory,
      itemName: 'Simple packed vegetarian meals',
      quantity: '15 packets',
      areaName: `Parkside Gate, ${location.name}`,
      dLat: 0.015,
      dLng: 0.004,
      availability: '12:00 – 19:00',
      contactPreference: 'Masked callback request' as const,
      validUntil: 'Today 19:00',
      verifiedSource: 'Verified volunteer (Demo)' as const,
    },
    {
      suffix: 'off-med',
      providerName: 'Dr. Mehta Clinic Volunteer (Demo)',
      category: 'Basic emergency supplies' as ResourceCategory,
      itemName: 'ORS sachets, bandages, and basic first-aid kits',
      quantity: '6 kits',
      areaName: `East Station Road, ${location.name}`,
      dLat: -0.011,
      dLng: -0.007,
      availability: 'Available today',
      contactPreference: 'In-app message only' as const,
      validUntil: 'Valid for 24 hours',
      verifiedSource: 'Verified volunteer (Demo)' as const,
    },
    {
      suffix: 'off-blanket',
      providerName: 'Meera S. (Demo)',
      category: 'Blankets' as ResourceCategory,
      itemName: 'Clean cotton blankets & dry towels',
      quantity: '5 sets',
      areaName: `South Enclave, ${location.name}`,
      dLat: 0.019,
      dLng: -0.014,
      availability: 'Evening pickup',
      contactPreference: 'In-app message only' as const,
      validUntil: 'Valid for 2 days',
      verifiedSource: 'Community submitted' as const,
    },
  ];

  return templates.map((t) => {
    const lat = location.lat + t.dLat;
    const lng = location.lng + t.dLng;
    return {
      id: `${location.id}-${t.suffix}`,
      providerName: t.providerName,
      category: t.category,
      itemName: t.itemName,
      quantity: t.quantity,
      areaName: t.areaName,
      lat,
      lng,
      distanceKm: haversineKm(location.lat, location.lng, lat, lng),
      availability: t.availability,
      contactPreference: t.contactPreference,
      validUntil: t.validUntil,
      verifiedSource: t.verifiedSource,
      isDemoData: true,
    };
  });
}

export function matchOffersToRequest(request: ResourceRequest, offers: ResourceOffer[]): ResourceOffer[] {
  const urgencyBoost = request.urgency === 'Critical' ? 1.5 : request.urgency === 'Urgent' ? 1.2 : 1;
  return [...offers]
    .filter((o) => o.category === request.category || (request.category === 'Other assistance' && true))
    .sort((a, b) => {
      const aScore = (a.verifiedSource === 'Verified volunteer (Demo)' ? 1.5 : 0) - a.distanceKm * urgencyBoost;
      const bScore = (b.verifiedSource === 'Verified volunteer (Demo)' ? 1.5 : 0) - b.distanceKm * urgencyBoost;
      return bScore - aScore;
    });
}

const P3_KEYS = {
  schedules: 'surakshasetu_p3_schedules_v1',
  family: 'surakshasetu_p3_family_v1',
  offers: 'surakshasetu_p3_offers_v1',
  requests: 'surakshasetu_p3_requests_v1',
  localRelayQueue: 'surakshasetu_p3_relay_queue_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, val: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore storage errors
  }
}

export const phase3Storage = {
  loadSchedules: () => readJson<PlannedJourney[]>(P3_KEYS.schedules, []),
  saveSchedules: (items: PlannedJourney[]) => writeJson(P3_KEYS.schedules, items),
  loadFamily: (loc: UserLocation) => readJson<FamilyCircle>(P3_KEYS.family, createInitialFamilyCircle(loc)),
  saveFamily: (circle: FamilyCircle) => writeJson(P3_KEYS.family, circle),
  loadOffers: (loc: UserLocation) => readJson<ResourceOffer[]>(P3_KEYS.offers, getDemoResourceOffers(loc)),
  saveOffers: (items: ResourceOffer[]) => writeJson(P3_KEYS.offers, items),
  loadRequests: () => readJson<ResourceRequest[]>(P3_KEYS.requests, []),
  saveRequests: (items: ResourceRequest[]) => writeJson(P3_KEYS.requests, items),
  loadLocalRelayQueue: () => readJson<string[]>(P3_KEYS.localRelayQueue, []),
  saveLocalRelayQueue: (ids: string[]) => writeJson(P3_KEYS.localRelayQueue, ids),
};
