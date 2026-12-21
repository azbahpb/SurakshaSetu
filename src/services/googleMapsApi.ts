import { apiUrl } from './apiConfig';
import type { AirQualityData, ForecastDay, SafePlace, SafePlaceCategory, UserLocation, WeatherData } from '../types/suraksha';

export const GMP_MAP_ID = 'DEMO_MAP_ID';
export const GMP_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

export function getGoogleMapsApiKey(): string {
  return (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';
}

export function emitGmpQuotaExceeded(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

export async function checkGmpQuotaError(res: Response): Promise<boolean> {
  if (res.status === 429) {
    emitGmpQuotaExceeded();
    return true;
  }
  try {
    const cloned = res.clone();
    const json = (await cloned.json()) as { error?: { status?: string; code?: number } };
    if (json?.error?.status === 'RESOURCE_EXHAUSTED' || json?.error?.code === 429) {
      emitGmpQuotaExceeded();
      return true;
    }
  } catch {
    // Non-JSON error
  }
  return false;
}

function mapGoogleWeatherCode(type?: string): number {
  const t = (type || '').toUpperCase();
  if (t.includes('THUNDER')) return 95;
  if (t.includes('HEAVY_RAIN') || t.includes('DOWNPOUR')) return 80;
  if (t.includes('RAIN') || t.includes('SHOWER')) return 61;
  if (t.includes('DRIZZLE')) return 51;
  if (t.includes('SNOW')) return 71;
  if (t.includes('FOG') || t.includes('HAZE') || t.includes('MIST')) return 45;
  if (t.includes('OVERCAST') || t.includes('CLOUDY')) return 3;
  if (t.includes('PARTLY')) return 2;
  if (t.includes('MOSTLY_CLEAR')) return 1;
  return 0;
}

function haversineKmLocal(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

export async function fetchGoogleWeather(location: UserLocation): Promise<WeatherData | null> {
  try {
    const res = await fetch(
      apiUrl(`/api/maps/weather?lat=${encodeURIComponent(location.lat)}&lng=${encodeURIComponent(location.lng)}`)
    );
    if (await checkGmpQuotaError(res)) return null;
    if (!res.ok) return null;

    const data = (await res.json()) as {
      current?: {
        temperature?: { degrees?: number };
        feelsLikeTemperature?: { degrees?: number };
        relativeHumidity?: number;
        wind?: { speed?: { value?: number } };
        weatherCondition?: { type?: string; description?: { text?: string } };
      };
      forecast?: {
        forecastDays?: Array<{
          displayDate?: { year: number; month: number; day: number };
          daytimeForecast?: {
            weatherCondition?: { type?: string; description?: { text?: string } };
            precipitation?: { probability?: { percent?: number } };
          };
          maxTemperature?: { degrees?: number };
          minTemperature?: { degrees?: number };
        }>;
      };
    };

    const cur = data?.current;
    if (typeof cur?.temperature?.degrees !== 'number') return null;

    const forecast: ForecastDay[] = (data.forecast?.forecastDays || []).slice(0, 5).map((d, idx) => {
      const dd = d.displayDate;
      const dateObj = dd ? new Date(dd.year, dd.month - 1, dd.day, 12, 0, 0) : new Date(Date.now() + idx * 86400000);
      const dayCode = mapGoogleWeatherCode(d.daytimeForecast?.weatherCondition?.type);
      return {
        dayName: idx === 0 ? 'Today' : dateObj.toLocaleDateString(undefined, { weekday: 'short' }),
        dateLabel: dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        tempMax: Math.round(Number(d.maxTemperature?.degrees ?? cur.temperature!.degrees)),
        tempMin: Math.round(Number(d.minTemperature?.degrees ?? cur.temperature!.degrees! - 5)),
        weatherCode: dayCode,
        description: d.daytimeForecast?.weatherCondition?.description?.text || 'Variable conditions',
        precipChance: Math.round(Number(d.daytimeForecast?.precipitation?.probability?.percent ?? 0)),
      };
    });

    return {
      temperatureC: Math.round(cur.temperature.degrees),
      feelsLikeC: Math.round(cur.feelsLikeTemperature?.degrees ?? cur.temperature.degrees),
      humidityPct: Math.round(cur.relativeHumidity ?? 0),
      windKmh: Math.round(cur.wind?.speed?.value ?? 0),
      weatherCode: mapGoogleWeatherCode(cur.weatherCondition?.type),
      description: cur.weatherCondition?.description?.text || 'Current conditions',
      updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isLive: true,
      sourceName: 'Google Weather API',
      forecast,
    };
  } catch {
    return null;
  }
}

export async function fetchGoogleAirQuality(
  location: UserLocation,
  getFallbackDetails: (aqi: number) => Pick<AirQualityData, 'category' | 'precaution'>
): Promise<AirQualityData | null> {
  try {
    const res = await fetch(apiUrl('/api/maps/air-quality'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat: location.lat, lng: location.lng }),
    });
    if (await checkGmpQuotaError(res)) return null;
    if (!res.ok) return null;

    const data = (await res.json()) as {
      indexes?: Array<{ code?: string; aqi?: number; category?: string }>;
      pollutants?: Array<{ code?: string; concentration?: { value?: number } }>;
      healthRecommendations?: { generalPopulation?: string };
    };

    const indexes = data?.indexes || [];
    const indCpcb = indexes.find((i) => i.code === 'ind_cpcb');
    const usaEpa = indexes.find((i) => i.code === 'usa_epa');
    const uaqi = indexes.find((i) => i.code === 'uaqi');
    const preferred = indCpcb || usaEpa || uaqi || indexes[0];
    if (typeof preferred?.aqi !== 'number') return null;

    const rawAqi = Math.max(0, Math.round(preferred.aqi));
    const isUaqi = preferred.code === 'uaqi';

    let category: AirQualityData['category'];
    let sourceName = 'Google Air Quality API';

    if (preferred.code === 'ind_cpcb') {
      sourceName = 'Google Air Quality API (NAQI)';
      if (rawAqi <= 50) category = 'Good';
      else if (rawAqi <= 100) category = 'Moderate';
      else if (rawAqi <= 200) category = 'Sensitive Groups';
      else if (rawAqi <= 300) category = 'Unhealthy';
      else if (rawAqi <= 400) category = 'Very Unhealthy';
      else category = 'Hazardous';
    } else if (preferred.code === 'usa_epa') {
      sourceName = 'Google Air Quality API (EPA)';
      category = getFallbackDetails(rawAqi).category;
    } else if (isUaqi) {
      // Google Universal AQI uses an inverted 0–100 scale (100 = best, 0 = worst)
      sourceName = 'Google Air Quality API (UAQI)';
      if (rawAqi >= 80) category = 'Good';
      else if (rawAqi >= 60) category = 'Moderate';
      else if (rawAqi >= 40) category = 'Sensitive Groups';
      else if (rawAqi >= 20) category = 'Unhealthy';
      else if (rawAqi >= 10) category = 'Very Unhealthy';
      else category = 'Hazardous';
    } else {
      category = getFallbackDetails(rawAqi).category;
    }

    const fallback = getFallbackDetails(rawAqi);
    const pm25 = data.pollutants?.find((p) => p.code === 'pm25')?.concentration?.value ?? 0;
    const pm10 = data.pollutants?.find((p) => p.code === 'pm10')?.concentration?.value ?? 0;

    return {
      aqi: rawAqi,
      category,
      pm25: Math.round(pm25 * 10) / 10,
      pm10: Math.round(pm10 * 10) / 10,
      precaution: data.healthRecommendations?.generalPopulation || fallback.precaution,
      updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isLive: true,
      sourceName,
    };
  } catch {
    return null;
  }
}

export async function fetchGooglePlacesText(query: string): Promise<UserLocation[] | null> {
  try {
    const res = await fetch(apiUrl('/api/maps/places/text'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ textQuery: query }),
    });
    if (await checkGmpQuotaError(res)) return null;
    if (!res.ok) return null;

    const data = (await res.json()) as {
      places?: Array<{
        id?: string;
        displayName?: { text?: string };
        formattedAddress?: string;
        shortFormattedAddress?: string;
        location?: { latitude?: number; longitude?: number };
        addressComponents?: Array<{ longText?: string; types?: string[] }>;
      }>;
    };

    const places = data?.places || [];
    if (places.length === 0) return [];

    return places
      .filter((p) => typeof p.location?.latitude === 'number' && typeof p.location?.longitude === 'number')
      .map((p, idx) => {
        const state = p.addressComponents?.find((c) => c.types?.includes('administrative_area_level_1'))?.longText;
        const country = p.addressComponents?.find((c) => c.types?.includes('country'))?.longText;
        return {
          id: p.id || `gplace-${idx}`,
          name: p.displayName?.text || query,
          region: state || p.shortFormattedAddress || p.formattedAddress || 'Selected area',
          country: country || '',
          lat: p.location!.latitude!,
          lng: p.location!.longitude!,
        };
      });
  } catch {
    return null;
  }
}

export async function fetchGoogleReverseGeocode(lat: number, lng: number): Promise<UserLocation | null> {
  try {
    const res = await fetch(
      apiUrl(`/api/maps/reverse-geocode?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`)
    );
    if (await checkGmpQuotaError(res)) return null;
    if (!res.ok) return null;

    const data = (await res.json()) as {
      results?: Array<{
        address_components?: Array<{ long_name: string; types: string[] }>;
        formatted_address?: string;
      }>;
    };
    const first = data?.results?.[0];
    if (!first) return null;
    const comps = first.address_components || [];
    const pick = (type: string) => comps.find((c) => c.types.includes(type))?.long_name;
    const locality =
      pick('sublocality_level_1') || pick('neighborhood') || pick('locality') || pick('administrative_area_level_2') || 'Current Location';
    const region = pick('administrative_area_level_1') || pick('locality') || '';
    const country = pick('country') || '';

    return {
      id: `gps-${lat.toFixed(3)}-${lng.toFixed(3)}`,
      name: locality,
      region,
      country,
      lat,
      lng,
      isGpsDetected: true,
    };
  } catch {
    return null;
  }
}

export async function fetchGooglePlacesNearby(
  location: UserLocation,
  includedTypes: string[] = ['hospital', 'police', 'fire_station']
): Promise<SafePlace[] | null> {
  try {
    const res = await fetch(apiUrl('/api/maps/places/nearby'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lat: location.lat,
        lng: location.lng,
        radiusMeters: 6000,
        includedTypes,
      }),
    });
    if (await checkGmpQuotaError(res)) return null;
    if (!res.ok) return null;

    const data = (await res.json()) as {
      places?: Array<{
        id?: string;
        displayName?: { text?: string };
        formattedAddress?: string;
        shortFormattedAddress?: string;
        location?: { latitude?: number; longitude?: number };
        types?: string[];
        primaryType?: string;
        nationalPhoneNumber?: string;
        googleMapsUri?: string;
        businessStatus?: string;
      }>;
    };

    const places = data?.places || [];
    if (places.length === 0) return [];

    return places
      .filter(
        (p) =>
          p.businessStatus !== 'CLOSED_PERMANENTLY' &&
          typeof p.location?.latitude === 'number' &&
          typeof p.location?.longitude === 'number'
      )
      .map((p, idx): SafePlace => {
        const types = p.types || [];
        let category: SafePlaceCategory = 'Medical facility';
        if (types.includes('police') || p.primaryType === 'police') category = 'Police station';
        else if (types.includes('fire_station') || p.primaryType === 'fire_station') category = 'Fire station';
        else if (types.includes('hospital') || p.primaryType === 'hospital') category = 'Hospital';

        const lat = p.location!.latitude!;
        const lng = p.location!.longitude!;

        return {
          id: p.id || `gnearby-${idx}`,
          name: p.displayName?.text || category,
          category,
          isVerifiedEvacuationShelter: false,
          address: p.shortFormattedAddress || p.formattedAddress || 'Address available on Google Maps',
          lat,
          lng,
          distanceKm: haversineKmLocal(location.lat, location.lng, lat, lng),
          contact: p.nationalPhoneNumber || 'Dial 112 for emergency dispatch',
          facilities:
            category === 'Hospital'
              ? ['Medical assistance', 'Emergency care']
              : category === 'Police station'
              ? ['Emergency reporting', 'Local coordination']
              : ['Fire & rescue dispatch'],
          operationalStatus:
            p.businessStatus === 'OPERATIONAL'
              ? 'Operational'
              : p.businessStatus === 'CLOSED_TEMPORARILY'
              ? 'Temporarily Closed'
              : 'Status Unconfirmed',
          suitableFor: ['flood', 'heatwave', 'air-pollution', 'severe-weather', 'other'],
          floodSafeElevation: category === 'Hospital' || category === 'Police station',
          coolingAvailable: category === 'Hospital',
          sourceLabel: 'Google Places API (New)',
          isDemoData: false,
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  } catch {
    return null;
  }
}
