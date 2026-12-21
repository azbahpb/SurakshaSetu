import type {
  AirQualityData,
  ForecastDay,
  HazardReport,
  HazardType,
  RiskAlert,
  RiskLevel,
  SafetyCheckResult,
  UserLocation,
  WeatherData,
} from '../types/suraksha';
import {
  fetchGoogleAirQuality,
  fetchGooglePlacesText,
  fetchGoogleReverseGeocode,
  fetchGoogleWeather,
} from './googleMapsApi';

export const PRESET_LOCATIONS: UserLocation[] = [
  { id: 'mumbai', name: 'Mumbai', region: 'Maharashtra', country: 'India', lat: 19.076, lng: 72.8777 },
  { id: 'delhi', name: 'New Delhi', region: 'Delhi NCR', country: 'India', lat: 28.6139, lng: 77.209 },
  { id: 'bengaluru', name: 'Bengaluru', region: 'Karnataka', country: 'India', lat: 12.9716, lng: 77.5946 },
  { id: 'chennai', name: 'Chennai', region: 'Tamil Nadu', country: 'India', lat: 13.0827, lng: 80.2707 },
  { id: 'kolkata', name: 'Kolkata', region: 'West Bengal', country: 'India', lat: 22.5726, lng: 88.3639 },
  { id: 'hyderabad', name: 'Hyderabad', region: 'Telangana', country: 'India', lat: 17.385, lng: 78.4867 },
  { id: 'pune', name: 'Pune', region: 'Maharashtra', country: 'India', lat: 18.5204, lng: 73.8567 },
  { id: 'ahmedabad', name: 'Ahmedabad', region: 'Gujarat', country: 'India', lat: 23.0225, lng: 72.5714 },
];

export const HAZARD_META: Record<HazardType, { label: string; shortLabel: string }> = {
  flood: { label: 'Floods & Waterlogging', shortLabel: 'Floods' },
  heatwave: { label: 'Heatwaves', shortLabel: 'Heatwaves' },
  'air-pollution': { label: 'Air Pollution', shortLabel: 'Air pollution' },
  drought: { label: 'Droughts & Water Stress', shortLabel: 'Droughts' },
  'severe-weather': { label: 'Severe Weather', shortLabel: 'Severe weather' },
  other: { label: 'Other Hazards', shortLabel: 'Other hazards' },
};

export const RISK_STYLES: Record<
  RiskLevel,
  {
    label: string;
    hex: string;
    textClass: string;
    bgSoftClass: string;
    borderClass: string;
  }
> = {
  high: {
    label: 'High risk',
    hex: '#DC2626',
    textClass: 'text-[#B91C1C]',
    bgSoftClass: 'bg-[#FEF2F2]',
    borderClass: 'border-[#FECACA]',
  },
  moderate: {
    label: 'Moderate risk',
    hex: '#D97706',
    textClass: 'text-[#B45309]',
    bgSoftClass: 'bg-[#FFFBEB]',
    borderClass: 'border-[#FDE68A]',
  },
  low: {
    label: 'Low risk',
    hex: '#8F4E7E',
    textClass: 'text-[#6F3560]',
    bgSoftClass: 'bg-[#FDECF5]',
    borderClass: 'border-[#EBC3DA]',
  },
};

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function describeWeatherCode(code: number): string {
  if (code === 0) return 'Clear sky';
  if (code === 1) return 'Mostly clear';
  if (code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Hazy / Fog';
  if (code >= 51 && code <= 57) return 'Light drizzle';
  if (code >= 61 && code <= 65) return 'Rain showers';
  if (code >= 66 && code <= 67) return 'Cold rain';
  if (code >= 71 && code <= 77) return 'Snowfall';
  if (code >= 80 && code <= 82) return 'Heavy rain showers';
  if (code >= 95) return 'Thunderstorm risk';
  return 'Variable conditions';
}

export function getAqiDetails(aqi: number): Pick<AirQualityData, 'category' | 'precaution'> {
  if (aqi <= 50) {
    return {
      category: 'Good',
      precaution: 'Air quality is comfortable for outdoor activity and normal ventilation.',
    };
  }
  if (aqi <= 100) {
    return {
      category: 'Moderate',
      precaution: 'Sensitive individuals should consider limiting prolonged outdoor exertion.',
    };
  }
  if (aqi <= 150) {
    return {
      category: 'Sensitive Groups',
      precaution: 'Children, older adults, and people with asthma may consider wearing a mask outdoors.',
    };
  }
  if (aqi <= 200) {
    return {
      category: 'Unhealthy',
      precaution: 'A well-fitted N95/KN95 mask is advisable for outdoor travel. Keep windows closed.',
    };
  }
  if (aqi <= 300) {
    return {
      category: 'Very Unhealthy',
      precaution: 'Avoid non-essential outdoor activity. Wear a protective mask if stepping outside.',
    };
  }
  return {
    category: 'Hazardous',
    precaution: 'Stay indoors with air filtration where possible. Follow local public health advisories.',
  };
}

export function getAqiTone(aqi: number): { hex: string; textClass: string; bgSoftClass: string; label: string } {
  if (aqi <= 50) return { hex: '#8F4E7E', textClass: 'text-[#6F3560]', bgSoftClass: 'bg-[#FDECF5]', label: 'Good' };
  if (aqi <= 100) return { hex: '#A86495', textClass: 'text-[#7F416F]', bgSoftClass: 'bg-[#FDF0F7]', label: 'Moderate' };
  if (aqi <= 150) return { hex: '#D97706', textClass: 'text-[#B45309]', bgSoftClass: 'bg-[#FFFBEB]', label: 'Sensitive' };
  if (aqi <= 200) return { hex: '#EA580C', textClass: 'text-[#C2410C]', bgSoftClass: 'bg-[#FFF7ED]', label: 'Unhealthy' };
  return { hex: '#DC2626', textClass: 'text-[#B91C1C]', bgSoftClass: 'bg-[#FEF2F2]', label: 'Severe' };
}

function buildDemoWeatherFallback(location: UserLocation): WeatherData {
  const seed = Math.abs(Math.round((location.lat + location.lng) * 10));
  const baseTemp = location.lat > 24 ? 31 : location.lat > 17 ? 29 : 27;
  const currentTemp = baseTemp + (seed % 4);
  const code = location.id === 'mumbai' || location.id === 'chennai' ? 61 : location.id === 'delhi' ? 45 : 2;
  const days = ['Today', 'Tue', 'Wed', 'Thu', 'Fri'];
  const today = new Date();
  const forecast: ForecastDay[] = days.map((_, i) => {
    const d = new Date(today.getTime() + i * 86400000);
    const dayName = i === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' });
    const dateLabel = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const dayCode = i === 1 && code === 61 ? 80 : i === 3 ? 2 : code;
    return {
      dayName,
      dateLabel,
      tempMax: currentTemp + (i % 3) - 1,
      tempMin: currentTemp - 7 + (i % 2),
      weatherCode: dayCode,
      description: describeWeatherCode(dayCode),
      precipChance: dayCode >= 60 ? 68 - i * 8 : 15 + (i * 5) % 25,
    };
  });

  return {
    temperatureC: currentTemp,
    feelsLikeC: currentTemp + 2,
    humidityPct: code >= 60 ? 78 : 54,
    windKmh: 14 + (seed % 8),
    weatherCode: code,
    description: describeWeatherCode(code),
    updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    isLive: false,
    sourceName: 'DEMO DATA',
    forecast,
  };
}

function buildDemoAqiFallback(location: UserLocation): AirQualityData {
  const baseAqiById: Record<string, number> = {
    delhi: 186,
    kolkata: 142,
    mumbai: 118,
    ahmedabad: 134,
    pune: 84,
    hyderabad: 92,
    chennai: 76,
    bengaluru: 68,
  };
  const aqi = baseAqiById[location.id] ?? 112;
  const details = getAqiDetails(aqi);
  return {
    aqi,
    category: details.category,
    pm25: Math.round(aqi * 0.42),
    pm10: Math.round(aqi * 0.85),
    precaution: details.precaution,
    updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    isLive: false,
    sourceName: 'DEMO DATA',
  };
}

async function fetchWithTimeout(url: string, timeoutMs = 5500): Promise<Response> {
  const controller = new AbortController();
  const id = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    window.clearTimeout(id);
  }
}

export async function fetchWeatherAndAQI(location: UserLocation): Promise<{
  weather: WeatherData;
  airQuality: AirQualityData;
}> {
  const [gWeather, gAqi] = await Promise.all([
    fetchGoogleWeather(location),
    fetchGoogleAirQuality(location, getAqiDetails),
  ]);

  let weather = gWeather;
  let airQuality = gAqi;

  if (!weather || !airQuality) {
    // Secondary live fallback if a specific Google environmental SKU is not yet enabled on the key
    const fallbackTasks: Array<Promise<void>> = [];
    if (!weather) {
      fallbackTasks.push(
        (async () => {
          try {
            const url =
              `https://api.open-meteo.com/v1/forecast?latitude=${location.lat}&longitude=${location.lng}` +
              `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
              `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
              `&timezone=auto&forecast_days=5`;
            const res = await fetchWithTimeout(url);
            if (!res.ok) return;
            const json = await res.json();
            if (!json?.current) return;
            const c = json.current;
            const d = json.daily;
            const forecast: ForecastDay[] = (d?.time || []).slice(0, 5).map((isoDate: string, idx: number) => {
              const dateObj = new Date(`${isoDate}T12:00:00`);
              const code = Number(d.weather_code?.[idx] ?? 0);
              return {
                dayName: idx === 0 ? 'Today' : dateObj.toLocaleDateString(undefined, { weekday: 'short' }),
                dateLabel: dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
                tempMax: Math.round(Number(d.temperature_2m_max?.[idx] ?? c.temperature_2m)),
                tempMin: Math.round(Number(d.temperature_2m_min?.[idx] ?? c.temperature_2m - 5)),
                weatherCode: code,
                description: describeWeatherCode(code),
                precipChance: Math.round(Number(d.precipitation_probability_max?.[idx] ?? 0)),
              };
            });
            const currentCode = Number(c.weather_code ?? 0);
            weather = {
              temperatureC: Math.round(Number(c.temperature_2m)),
              feelsLikeC: Math.round(Number(c.apparent_temperature ?? c.temperature_2m)),
              humidityPct: Math.round(Number(c.relative_humidity_2m ?? 0)),
              windKmh: Math.round(Number(c.wind_speed_10m ?? 0)),
              weatherCode: currentCode,
              description: describeWeatherCode(currentCode),
              updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              isLive: true,
              sourceName: 'Open-Meteo (fallback)',
              forecast,
            };
          } catch {
            // Fall through to demo fallback
          }
        })()
      );
    }

    if (!airQuality) {
      fallbackTasks.push(
        (async () => {
          try {
            const url =
              `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${location.lat}&longitude=${location.lng}` +
              `&current=us_aqi,pm2_5,pm10&timezone=auto`;
            const res = await fetchWithTimeout(url);
            if (!res.ok) return;
            const json = await res.json();
            if (typeof json?.current?.us_aqi !== 'number') return;
            const c = json.current;
            const aqiVal = Math.max(0, Math.round(Number(c.us_aqi)));
            const details = getAqiDetails(aqiVal);
            airQuality = {
              aqi: aqiVal,
              category: details.category,
              pm25: Math.round(Number(c.pm2_5 ?? 0) * 10) / 10,
              pm10: Math.round(Number(c.pm10 ?? 0) * 10) / 10,
              precaution: details.precaution,
              updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              isLive: true,
              sourceName: 'Open-Meteo AQI (fallback)',
            };
          } catch {
            // Fall through to demo fallback
          }
        })()
      );
    }

    await Promise.all(fallbackTasks);
  }

  return {
    weather: weather ?? buildDemoWeatherFallback(location),
    airQuality: airQuality ?? buildDemoAqiFallback(location),
  };
}

export async function searchLocations(query: string): Promise<UserLocation[]> {
  const trimmed = query.trim();
  if (!trimmed) return PRESET_LOCATIONS;

  const localMatches = PRESET_LOCATIONS.filter(
    (loc) =>
      loc.name.toLowerCase().includes(trimmed.toLowerCase()) ||
      loc.region.toLowerCase().includes(trimmed.toLowerCase())
  );

  const googleResults = await fetchGooglePlacesText(trimmed);
  if (googleResults && googleResults.length > 0) {
    return googleResults;
  }

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      trimmed
    )}&count=6&language=en&format=json`;
    const res = await fetchWithTimeout(url, 4500);
    if (!res.ok) return localMatches;
    const data = await res.json();
    if (!Array.isArray(data?.results) || data.results.length === 0) return localMatches;
    return data.results.map((item: { id?: number; name: string; admin1?: string; country?: string; latitude: number; longitude: number }) => ({
      id: `geo-${item.id ?? `${item.latitude.toFixed(3)}-${item.longitude.toFixed(3)}`}`,
      name: item.name,
      region: item.admin1 || item.country || 'Selected area',
      country: item.country || '',
      lat: item.latitude,
      lng: item.longitude,
    }));
  } catch {
    return localMatches;
  }
}

export async function reverseGeocode(lat: number, lng: number): Promise<UserLocation> {
  const googleResolved = await fetchGoogleReverseGeocode(lat, lng);
  if (googleResolved) {
    return googleResolved;
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=13`;
    const res = await fetchWithTimeout(url, 4500);
    if (res.ok) {
      const data = await res.json();
      const addr = data?.address || {};
      const locality =
        addr.suburb || addr.neighbourhood || addr.city_district || addr.city || addr.town || addr.village || 'Current Location';
      const region = addr.state || addr.city || addr.county || '';
      const country = addr.country || '';
      return {
        id: `gps-${lat.toFixed(3)}-${lng.toFixed(3)}`,
        name: locality,
        region,
        country,
        lat,
        lng,
        isGpsDetected: true,
      };
    }
  } catch {
    // Graceful fallback to nearest preset label with exact coordinates
  }

  let nearest = PRESET_LOCATIONS[0];
  let bestDist = Infinity;
  for (const city of PRESET_LOCATIONS) {
    const d = haversineKm(lat, lng, city.lat, city.lng);
    if (d < bestDist) {
      bestDist = d;
      nearest = city;
    }
  }

  return {
    id: `gps-${lat.toFixed(3)}-${lng.toFixed(3)}`,
    name: bestDist < 35 ? `Near ${nearest.name}` : `Detected location (${lat.toFixed(2)}, ${lng.toFixed(2)})`,
    region: bestDist < 35 ? nearest.region : 'GPS Coordinates',
    country: bestDist < 35 ? nearest.country : '',
    lat,
    lng,
    isGpsDetected: true,
  };
}

/**
 * Generates clearly labelled DEMONSTRATION hazard zones anchored around the
 * user's active coordinates so Phase 1 map exploration, distance math, and
 * marker inspection work meaningfully anywhere in the world before Phase 2
 * live backend feeds are connected.
 */
export function getDemoHazardsForLocation(location: UserLocation): HazardReport[] {
  const templates: Array<{
    idSuffix: string;
    areaName: string;
    shortLabel: string;
    type: HazardType;
    riskLevel: RiskLevel;
    dLat: number;
    dLng: number;
    radiusMeters: number;
    description: string;
    lastUpdated: string;
    sourceCategory: HazardReport['sourceCategory'];
    sourceName: string;
    precautions: string[];
  }> = [
    {
      idSuffix: 'flood-1',
      areaName: 'Low-Lying Underpass & Transit Corridor',
      shortLabel: 'Waterlogging reported',
      type: 'flood',
      riskLevel: 'high',
      dLat: 0.0185,
      dLng: -0.014,
      radiusMeters: 620,
      description:
        'Demo scenario: Heavy surface runoff has led to knee-deep waterlogging along the main subway approach and adjoining feeder lane. Two-wheeler traffic is advised to detour via elevated roads.',
      lastUpdated: '12 min ago',
      sourceCategory: 'Community Report',
      sourceName: 'DEMO DATA · Local Volunteer Feed',
      precautions: [
        'Avoid walking or driving through moving or standing water.',
        'Switch to higher parallel routes and allow extra commute time.',
        'Keep mobile devices charged and monitor local drainage updates.',
      ],
    },
    {
      idSuffix: 'aqi-1',
      areaName: 'Industrial Ring & Freight Junction',
      shortLabel: 'High AQI',
      type: 'air-pollution',
      riskLevel: 'high',
      dLat: -0.0085,
      dLng: 0.012,
      radiusMeters: 700,
      description:
        'Demo scenario: Elevated PM2.5 particulate readings combined with calm evening wind are trapping dust and exhaust near the arterial cargo junction.',
      lastUpdated: '18 min ago',
      sourceCategory: 'Official Warning',
      sourceName: 'DEMO DATA · Air Quality Network Model',
      precautions: [
        'Wear an N95/KN95 mask when commuting through this corridor.',
        'Limit outdoor jogging, cycling, and prolonged exposure for children.',
        'Keep indoor windows closed during peak evening traffic hours.',
      ],
    },
    {
      idSuffix: 'heat-1',
      areaName: 'East Commercial Plaza',
      shortLabel: 'Elevated heat stress',
      type: 'heatwave',
      riskLevel: 'moderate',
      dLat: 0.009,
      dLng: 0.024,
      radiusMeters: 540,
      description:
        'Demo scenario: Exposed asphalt surfaces and low tree canopy are elevating afternoon heat index levels above surrounding residential streets.',
      lastUpdated: '34 min ago',
      sourceCategory: 'AI Assessment',
      sourceName: 'DEMO DATA · Heat Island Pattern Model',
      precautions: [
        'Carry drinking water and schedule outdoor errands before 11:00 or after 16:00.',
        'Take short shade breaks if working or waiting outdoors.',
        'Watch for signs of dizziness, headache, or unusual fatigue.',
      ],
    },
    {
      idSuffix: 'weather-1',
      areaName: 'Westward Ridge & Flyover',
      shortLabel: 'Gusty crosswinds advisory',
      type: 'severe-weather',
      riskLevel: 'moderate',
      dLat: -0.019,
      dLng: -0.021,
      radiusMeters: 580,
      description:
        'Demo scenario: Intermittent wind gusts near open elevated stretches may affect temporary signage, loose balcony items, and light vehicles.',
      lastUpdated: '41 min ago',
      sourceCategory: 'Official Warning',
      sourceName: 'DEMO DATA · Regional Weather Desk',
      precautions: [
        'Secure potted plants and loose objects on balconies and rooftops.',
        'Avoid parking directly beneath aging trees or large hoardings.',
        'Drive cautiously across open bridge and flyover sections.',
      ],
    },
    {
      idSuffix: 'drought-1',
      areaName: 'Outer Reservoir Catchment Ward',
      shortLabel: 'Low groundwater reserve',
      type: 'drought',
      riskLevel: 'moderate',
      dLat: 0.031,
      dLng: 0.006,
      radiusMeters: 680,
      description:
        'Demo scenario: Seasonal storage levels are tracking slightly below average, prompting voluntary conservation guidance across residential complexes.',
      lastUpdated: '2 hr ago',
      sourceCategory: 'AI Assessment',
      sourceName: 'DEMO DATA · Resource Advisory Model',
      precautions: [
        'Prioritise stored water for drinking, hygiene, and essential cooking.',
        'Inspect household taps and overhead tanks to eliminate slow leaks.',
        'Follow scheduled municipal supply timings calmly without hoarding.',
      ],
    },
    {
      idSuffix: 'low-1',
      areaName: 'Central Botanical Park District',
      shortLabel: 'Normal observed conditions',
      type: 'other',
      riskLevel: 'low',
      dLat: -0.005,
      dLng: -0.009,
      radiusMeters: 480,
      description:
        'Demo scenario: Clear access roads, intact tree canopy, and no active flooding or congestion reported in this immediate demonstration zone.',
      lastUpdated: '22 min ago',
      sourceCategory: 'Community Report',
      sourceName: 'DEMO DATA · Neighbourhood Check-in',
      precautions: [
        'Routine precautions apply; stay aware of changing weather forecasts.',
        'Absence of high-risk alerts does not guarantee zero hazard—remain attentive.',
      ],
    },
    {
      idSuffix: 'low-2',
      areaName: 'Lakeside Civic Library & Shelter Hub',
      shortLabel: 'Clear access corridor',
      type: 'other',
      riskLevel: 'low',
      dLat: 0.012,
      dLng: -0.029,
      radiusMeters: 420,
      description:
        'Demo scenario: Elevated ground with unobstructed road connectivity. Marked as a sample reference zone demonstrating low-risk status on the map.',
      lastUpdated: '29 min ago',
      sourceCategory: 'Official Warning',
      sourceName: 'DEMO DATA · Civic Directory',
      precautions: [
        'Note nearest elevated landmark in advance for future emergencies.',
        'Keep family contact details saved offline.',
      ],
    },
  ];

  return templates
    .map((t) => {
      const lat = location.lat + t.dLat;
      const lng = location.lng + t.dLng;
      return {
        id: `${location.id}-${t.idSuffix}`,
        areaName: t.areaName,
        shortLabel: t.shortLabel,
        type: t.type,
        riskLevel: t.riskLevel,
        lat,
        lng,
        radiusMeters: t.radiusMeters,
        distanceKm: haversineKm(location.lat, location.lng, lat, lng),
        description: t.description,
        lastUpdated: t.lastUpdated,
        sourceCategory: t.sourceCategory,
        sourceName: t.sourceName,
        precautions: t.precautions,
        isDemoData: true,
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export function getDemoAlertsForLocation(location: UserLocation): RiskAlert[] {
  return [
    {
      id: `${location.id}-alert-1`,
      title: `Surface Waterlogging Watch — ${location.name} Transit Zones`,
      hazardType: 'flood',
      riskLevel: 'high',
      sourceCategory: 'Official Warning',
      sourceName: 'DEMO DATA · Municipal Control Room (Sample)',
      summary:
        'Simulated advisory showing how verified official warnings will appear with clear authority attribution and calm instructions.',
      action: 'Plan elevated detour routes and review your household go-bag checklist.',
      updatedAt: 'Updated 15 min ago',
      isDemoData: true,
    },
    {
      id: `${location.id}-alert-2`,
      title: 'Particulate Dust & Haze Near Arterial Junction',
      hazardType: 'air-pollution',
      riskLevel: 'moderate',
      sourceCategory: 'Community Report',
      sourceName: 'DEMO DATA · Citizen Observation Feed',
      summary:
        'Multiple sample neighbour reports highlight reduced visibility and dry dust near peak-hour crossings.',
      action: 'Carry a protective mask if travelling through open corridors today.',
      updatedAt: 'Updated 28 min ago',
      isDemoData: true,
    },
    {
      id: `${location.id}-alert-3`,
      title: 'Afternoon Heat Exposure Window (12:30 – 16:00)',
      hazardType: 'heatwave',
      riskLevel: 'moderate',
      sourceCategory: 'AI Assessment',
      sourceName: 'DEMO DATA · SurakshaSetu Pattern Model',
      summary:
        'Demonstration forecast assessment estimating higher perceived warmth across low-shade paved zones based on temperature and humidity.',
      action: 'Hydrate proactively and check in on elderly relatives during peak afternoon hours.',
      updatedAt: 'Updated 42 min ago',
      isDemoData: true,
    },
  ];
}

export async function runLocationSafetyCheck(
  query: string,
  fallbackLocation: UserLocation
): Promise<SafetyCheckResult> {
  const candidates = await searchLocations(query);
  const resolved = candidates[0] || {
    ...fallbackLocation,
    id: `custom-${Date.now()}`,
    name: query.trim() || fallbackLocation.name,
    region: 'Searched locality (approximate area)',
  };

  const { weather, airQuality } = await fetchWeatherAndAQI(resolved);
  const localHazards = getDemoHazardsForLocation(resolved);
  const nearbyHigh = localHazards.filter((h) => h.riskLevel === 'high' && h.distanceKm <= 4);
  const nearbyModerate = localHazards.filter((h) => h.riskLevel === 'moderate' && h.distanceKm <= 4);

  const concerns: string[] = [];
  if (airQuality.aqi >= 151) {
    concerns.push(`Elevated AQI of ${airQuality.aqi} (${airQuality.category}) may affect respiratory comfort outdoors.`);
  } else if (airQuality.aqi >= 101) {
    concerns.push(`Moderate-to-sensitive air quality (AQI ${airQuality.aqi}).`);
  }
  if (weather.weatherCode >= 60) {
    concerns.push(`Wet weather detected (${weather.description}) — watch for slippery roads and low-lying pooling.`);
  }
  if (weather.temperatureC >= 36) {
    concerns.push(`High ambient temperature (${weather.temperatureC}°C) — increased heat exhaustion risk.`);
  }
  if (nearbyHigh.length > 0) {
    concerns.push(
      `${nearbyHigh.length} high-risk sample hazard zone${nearbyHigh.length > 1 ? 's' : ''} mapped within 4 km (DEMO DATA).`
    );
  }
  if (nearbyModerate.length > 0) {
    concerns.push(
      `${nearbyModerate.length} moderate-risk sample advisory zone${nearbyModerate.length > 1 ? 's' : ''} nearby (DEMO DATA).`
    );
  }

  let riskCategory: SafetyCheckResult['riskCategory'] = 'Low Observed Risk';
  let riskLevel: RiskLevel = 'low';
  if (airQuality.aqi >= 200 || weather.weatherCode >= 95 || nearbyHigh.length > 0) {
    riskCategory = 'Elevated Risk';
    riskLevel = 'high';
  } else if (airQuality.aqi >= 101 || weather.weatherCode >= 60 || weather.temperatureC >= 36 || nearbyModerate.length > 0) {
    riskCategory = 'Moderate Caution';
    riskLevel = 'moderate';
  } else if (localHazards.length === 0) {
    riskCategory = 'Insufficient Reports';
    riskLevel = 'moderate';
  }

  const precautions: string[] = [
    airQuality.precaution,
    weather.weatherCode >= 60
      ? 'Avoid low-lying underpasses during sustained rainfall and check traffic updates before departing.'
      : 'Keep hydration handy and review local conditions again before travelling.',
    'Confirm official municipal or disaster-management guidance before entering unfamiliar areas.',
  ];

  const dataSources = [
    weather.isLive ? `Weather: ${weather.sourceName} (Live)` : 'Weather: DEMO DATA fallback',
    airQuality.isLive ? `Air Quality: ${airQuality.sourceName} (Live)` : 'Air Quality: DEMO DATA fallback',
    'Hazard Zones & Local Reports: DEMO DATA (Official feeds pending)',
  ];

  return {
    query: query.trim(),
    resolvedLocation: resolved,
    riskCategory,
    riskLevel,
    weather,
    airQuality,
    concerns,
    nearbyHazards: localHazards.slice(0, 4),
    precautions,
    coverageNote:
      'Important: A low count of active reports does not confirm that a location is completely safe. Live official disaster-management feeds will be integrated in a future phase—always observe ground conditions and local authorities.',
    checkedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    dataSources,
    containsDemoData: true,
  };
}
