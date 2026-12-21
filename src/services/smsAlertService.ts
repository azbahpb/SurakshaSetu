import type {
  AirQualityData,
  DailyCheckInItem,
  FamilyMemberPreview,
  HazardReport,
  SmsAlertItem,
  UserLocation,
  WeatherData,
} from '../types/suraksha';

/**
 * Generates calm, factual, non-panic SMS/notification alert previews tied to the
 * user's location and demo Risk Map data. Always marked DEMO until a live SMS
 * provider and verified official warning feed are connected.
 */
export function buildCalmAlertsForLocation(
  location: UserLocation,
  weather: WeatherData | null,
  airQuality: AirQualityData | null,
  hazards: HazardReport[]
): SmsAlertItem[] {
  const nearestFlood = hazards.find((h) => h.type === 'flood');
  const nearestLowSafe = hazards.find((h) => h.riskLevel === 'low');
  const safeHubName = nearestLowSafe?.areaName || 'Lakeside Civic Library & Shelter Hub';
  const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const alerts: SmsAlertItem[] = [
    {
      id: `sms-rain-${location.id}`,
      hazardType: 'flood',
      title: 'Heavy Rainfall & Waterlogging Update',
      affectedLocation: nearestFlood?.areaName || `${location.name} low-lying approaches`,
      riskLevel: 'high',
      distanceKm: nearestFlood?.distanceKm ?? 2.8,
      timing: 'Reported recently · Next 3 hours',
      message: `Safety Update: Heavy rainfall and waterlogging have been reported approximately ${
        nearestFlood?.distanceKm ?? 2.8
      } km from your saved location (${location.name}). Please avoid waterlogged roads and monitor official updates. Nearest reference shelter: ${safeHubName}.`,
      precaution: 'Choose elevated routes, avoid standing water, and allow extra travel time.',
      nearestSafeLocation: safeHubName,
      source: 'DEMO DATA · Local Weather & Volunteer Preview',
      timestamp: `Prepared ${nowLabel}`,
      channel: 'SMS',
      isDemoData: true,
    },
    {
      id: `sms-aqi-${location.id}`,
      hazardType: 'air-pollution',
      title: 'Air Quality Advisory',
      affectedLocation: `${location.name} urban corridors`,
      riskLevel: (airQuality?.aqi ?? 110) >= 151 ? 'high' : 'moderate',
      distanceKm: 1.4,
      timing: 'Current reading window',
      message: `Safety Update: Air quality near ${location.name} is currently ${
        airQuality ? `AQI ${airQuality.aqi} (${airQuality.category})` : 'moderately elevated (sample)'
      }. Sensitive groups may prefer wearing a protective mask during outdoor travel.`,
      precaution: airQuality?.precaution || 'Consider wearing a protective mask outdoors.',
      nearestSafeLocation: safeHubName,
      source: airQuality?.isLive ? `${airQuality.sourceName} + DEMO SMS` : 'DEMO DATA · Air Quality Preview',
      timestamp: `Prepared ${nowLabel}`,
      channel: 'In-Website',
      isDemoData: true,
    },
    {
      id: `sms-heat-${location.id}`,
      hazardType: 'heatwave',
      title: 'Daytime Heat Awareness',
      affectedLocation: `${location.name} exposed commercial zones`,
      riskLevel: (weather?.temperatureC ?? 30) >= 36 ? 'high' : 'moderate',
      distanceKm: 2.1,
      timing: 'Peak afternoon (12:00 – 16:00)',
      message: `Safety Update: Warm daytime conditions are expected around ${location.name}. Carry drinking water, use shade where possible, and check on elderly family members calmly.`,
      precaution: 'Hydrate regularly and schedule strenuous outdoor errands for cooler hours.',
      nearestSafeLocation: safeHubName,
      source: 'DEMO DATA · Heat Advisory Preview',
      timestamp: `Prepared ${nowLabel}`,
      channel: 'Push',
      isDemoData: true,
    },
  ];

  // Family proximity alert preview: ONLY triggered for members who explicitly share location
  const familyPreview: FamilyMemberPreview[] = [
    {
      id: 'fam-demo-1',
      name: 'Priya (Sample Family Contact)',
      relationship: 'Sister',
      hasSharedLocation: true,
      sharedAreaName: nearestFlood?.areaName || `${location.name} East Transit Corridor`,
      distanceToRiskKm: 1.2,
      nearbyHazardLabel: 'Waterlogging reported',
      isDemoData: true,
    },
    {
      id: 'fam-demo-2',
      name: 'Ramesh (Sample Family Contact)',
      relationship: 'Father',
      hasSharedLocation: false, // Intentionally skipped — no unnecessary notification!
      isDemoData: true,
    },
  ];

  for (const member of familyPreview) {
    if (member.hasSharedLocation && member.sharedAreaName && typeof member.distanceToRiskKm === 'number') {
      alerts.push({
        id: `sms-fam-${member.id}`,
        hazardType: 'flood',
        title: `Family Location Update — ${member.name}`,
        affectedLocation: member.sharedAreaName,
        riskLevel: 'moderate',
        distanceKm: member.distanceToRiskKm,
        timing: 'Demo shared location check',
        message: `Safety Update: ${member.name} has shared their location approximately ${member.distanceToRiskKm} km from a sample reported zone (${member.nearbyHazardLabel}). Consider sending a calm check-in message.`,
        precaution: 'Reach out calmly by phone or message; avoid sending alarmist alerts.',
        nearestSafeLocation: safeHubName,
        source: 'DEMO DATA · Family Safety Preview (Shared locations only)',
        timestamp: `Prepared ${nowLabel}`,
        channel: 'In-Website',
        isDemoData: true,
        isFamilyAlert: true,
        familyMemberName: member.name,
      });
    }
  }

  return alerts;
}

export function buildDailySafetyCheckIn(
  location: UserLocation,
  weather: WeatherData | null,
  airQuality: AirQualityData | null,
  hazards: HazardReport[]
): DailyCheckInItem[] {
  const items: DailyCheckInItem[] = [];
  const temp = weather?.temperatureC;
  const code = weather?.weatherCode ?? 0;
  const aqi = airQuality?.aqi;

  if (typeof temp === 'number' && temp >= 35) {
    items.push({
      id: 'ci-heat',
      category: 'Heatwave',
      tone: 'high',
      headline: `High temperatures expected in ${location.name} (${temp}°C)`,
      guidance:
        'Stay hydrated and avoid unnecessary outdoor activities during peak heat (12:00 – 16:00). Check on older adults and children.',
      sourceLabel: weather?.isLive ? `Live · ${weather.sourceName}` : 'DEMO DATA',
    });
  } else if (typeof temp === 'number' && temp >= 30) {
    items.push({
      id: 'ci-warm',
      category: 'Conditions',
      tone: 'caution',
      headline: `Warm daytime weather (${temp}°C)`,
      guidance:
        'Carry drinking water for afternoon errands and wear light, breathable clothing when travelling outdoors.',
      sourceLabel: weather?.isLive ? `Live · ${weather.sourceName}` : 'DEMO DATA',
    });
  }

  if (typeof aqi === 'number' && aqi >= 151) {
    items.push({
      id: 'ci-aqi',
      category: 'Air Quality',
      tone: 'high',
      headline: `Air quality in ${location.name} is poor today (AQI ${aqi})`,
      guidance:
        'Consider wearing a suitable protective mask when outdoors, particularly if you are sensitive to air pollution or asthma.',
      sourceLabel: airQuality?.isLive ? `Live · ${airQuality.sourceName}` : 'DEMO DATA',
    });
  } else if (typeof aqi === 'number' && aqi >= 101) {
    items.push({
      id: 'ci-aqi-mod',
      category: 'Air Quality',
      tone: 'caution',
      headline: `Moderately elevated air quality (AQI ${aqi})`,
      guidance:
        'Sensitive groups, children, and elderly residents may feel more comfortable limiting long outdoor exertion.',
      sourceLabel: airQuality?.isLive ? `Live · ${airQuality.sourceName}` : 'DEMO DATA',
    });
  } else if (typeof aqi === 'number') {
    items.push({
      id: 'ci-aqi-good',
      category: 'Air Quality',
      tone: 'info',
      headline: `Comfortable air quality observed (AQI ${aqi})`,
      guidance:
        'Current readings support normal outdoor walks and indoor ventilation. Conditions can change with traffic and wind.',
      sourceLabel: airQuality?.isLive ? `Live · ${airQuality.sourceName}` : 'DEMO DATA',
    });
  }

  if (code >= 60) {
    items.push({
      id: 'ci-rain',
      category: 'Rainfall',
      tone: 'caution',
      headline: 'Rainfall expected today',
      guidance:
        'Carry appropriate rain protection and avoid roads with reported waterlogging or poor visibility.',
      sourceLabel: weather?.isLive ? `Live · ${weather.sourceName}` : 'DEMO DATA',
    });
  }

  const hasDroughtSample = hazards.some((h) => h.type === 'drought');
  if (hasDroughtSample) {
    items.push({
      id: 'ci-drought',
      category: 'Drought',
      tone: 'info',
      headline: 'Water conservation reminder (sample)',
      guidance:
        'Use drinking water responsibly, fix slow household taps promptly, and check official local water supply updates.',
      sourceLabel: 'DEMO DATA · Local Advisory Preview',
    });
  }

  items.push({
    id: 'ci-tip',
    category: 'Tip',
    tone: 'info',
    headline: 'Daily preparedness habit',
    guidance:
      'Keep your emergency contacts updated inside Emergency Help so they remain accessible even when offline.',
    sourceLabel: 'SurakshaSetu Guidance',
  });

  return items;
}
