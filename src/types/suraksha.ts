export type AppPage =
  | 'home'
  | 'risk-map'
  | 'ai-assistant'
  | 'emergency-help'
  | 'family-safety'
  | 'community'
  | 'building-preparedness'
  | 'emergency-fund'
  | 'admin'
  | 'about';

export type HazardType =
  | 'flood'
  | 'heatwave'
  | 'air-pollution'
  | 'drought'
  | 'severe-weather'
  | 'other';

export type RiskLevel = 'high' | 'moderate' | 'low';

export type SourceCategory =
  | 'Official Warning'
  | 'Community Report'
  | 'AI Assessment';

export interface UserLocation {
  id: string;
  name: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
  isGpsDetected?: boolean;
}

export interface ForecastDay {
  dateLabel: string;
  dayName: string;
  tempMax: number;
  tempMin: number;
  weatherCode: number;
  description: string;
  precipChance: number;
}

export interface WeatherData {
  temperatureC: number;
  feelsLikeC: number;
  humidityPct: number;
  windKmh: number;
  weatherCode: number;
  description: string;
  updatedAt: string;
  isLive: boolean;
  sourceName: string;
  forecast: ForecastDay[];
}

export interface AirQualityData {
  aqi: number;
  category: 'Good' | 'Moderate' | 'Sensitive Groups' | 'Unhealthy' | 'Very Unhealthy' | 'Hazardous';
  pm25: number;
  pm10: number;
  precaution: string;
  updatedAt: string;
  isLive: boolean;
  sourceName: string;
}

export interface HazardReport {
  id: string;
  areaName: string;
  shortLabel: string;
  type: HazardType;
  riskLevel: RiskLevel;
  lat: number;
  lng: number;
  radiusMeters: number;
  distanceKm: number;
  description: string;
  lastUpdated: string;
  sourceCategory: SourceCategory;
  sourceName: string;
  precautions: string[];
  isDemoData: boolean;
}

export interface RiskAlert {
  id: string;
  title: string;
  hazardType: HazardType;
  riskLevel: RiskLevel;
  sourceCategory: SourceCategory;
  sourceName: string;
  summary: string;
  action: string;
  updatedAt: string;
  isDemoData: boolean;
}

export interface SafetyCheckResult {
  query: string;
  resolvedLocation: UserLocation;
  riskCategory: 'Elevated Risk' | 'Moderate Caution' | 'Low Observed Risk' | 'Insufficient Reports';
  riskLevel: RiskLevel;
  weather: WeatherData;
  airQuality: AirQualityData;
  concerns: string[];
  nearbyHazards: HazardReport[];
  precautions: string[];
  coverageNote: string;
  checkedAt: string;
  dataSources: string[];
  containsDemoData: boolean;
}

export interface UserProfile {
  name: string;
  defaultCityId: string;
  householdSize: string;
  emergencyNote: string;
}

export type LanguageCode =
  | 'en'
  | 'hi'
  | 'mr'
  | 'gu'
  | 'bn'
  | 'ta'
  | 'te'
  | 'kn'
  | 'ml'
  | 'pa';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  bcp47: string;
  greeting: string;
  quickPrompts: string[];
}

export interface SourceCitationItem {
  id: string;
  title: string;
  publisher: string;
  url: string;
  section: string;
  updatedDate: string;
  sourceType: 'Official Reference';
  relevanceScore?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  spokenText?: string;
  language: LanguageCode;
  spokenInputLanguage?: LanguageCode;
  translatedUserText?: string;
  isUrgentEmergency?: boolean;
  emergencyActionTip?: string;
  answerMode?: string;
  sourceCitations?: SourceCitationItem[];
  knowledgeConfidence?: 'grounded-official' | 'general-ai';
  timestamp: string;
  isError?: boolean;
}

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relationship: string;
  createdAt: string;
}

export interface SosDispatchResult {
  mode: 'demo' | 'live';
  providerConfigured: boolean;
  delivered: boolean;
  locationLabel: string;
  mapUrl?: string;
  summary: string;
  results: Array<{
    name: string;
    phone: string;
    relationship: string;
    status: string;
    detail: string;
  }>;
  processedAt: string;
}

export interface FamilyMemberPreview {
  id: string;
  name: string;
  relationship: string;
  hasSharedLocation: boolean;
  sharedAreaName?: string;
  distanceToRiskKm?: number;
  nearbyHazardLabel?: string;
  isDemoData: boolean;
}

export interface SmsAlertItem {
  id: string;
  hazardType: HazardType;
  title: string;
  affectedLocation: string;
  riskLevel: RiskLevel;
  distanceKm?: number;
  timing: string;
  message: string;
  precaution: string;
  nearestSafeLocation: string;
  source: string;
  timestamp: string;
  channel: 'SMS' | 'In-Website' | 'Push';
  isDemoData: boolean;
  isFamilyAlert?: boolean;
  familyMemberName?: string;
}

export interface CheckInPreference {
  morningSummary: boolean;
  inWebsiteAlerts: boolean;
  pushNotifications: boolean;
  smsAlerts: boolean;
}

export interface DailyCheckInItem {
  id: string;
  category: 'Heatwave' | 'Air Quality' | 'Rainfall' | 'Drought' | 'Conditions' | 'Tip';
  tone: 'info' | 'caution' | 'high';
  headline: string;
  guidance: string;
  sourceLabel: string;
}

export interface QueuedOfflineReport {
  id: string;
  title: string;
  hazardType: HazardType;
  locationText: string;
  details: string;
  createdAt: string;
  status: 'queued' | 'synced';
}

export interface SavedSafeLocation {
  id: string;
  name: string;
  category: string;
  note: string;
  savedAt: string;
}

export type ConnectivityMode = 'online' | 'low' | 'offline';

export interface RouteStop {
  id: string;
  label: string;
}

export interface PlannedJourney {
  id: string;
  startName: string;
  startLat: number;
  startLng: number;
  destName: string;
  destLat: number;
  destLng: number;
  stops: RouteStop[];
  date: string;
  departureTime: string;
  originalPath: Array<[number, number]>;
  saferPath: Array<[number, number]>;
  distanceKm: number;
  saferDistanceKm: number;
  estMinutes: number;
  saferEstMinutes: number;
  riskLevel: RiskLevel;
  hazardsAlongRoute: HazardReport[];
  reasonText: string;
  conditionChangedAlert?: string;
}

export type SafePlaceCategory =
  | 'Emergency shelter'
  | 'Evacuation centre'
  | 'Hospital'
  | 'Medical facility'
  | 'Police station'
  | 'Fire station'
  | 'Relief centre';

export interface SafePlace {
  id: string;
  name: string;
  category: SafePlaceCategory;
  isVerifiedEvacuationShelter: boolean;
  address: string;
  lat: number;
  lng: number;
  distanceKm: number;
  contact: string;
  facilities: string[];
  operationalStatus: 'Open (Demo)' | 'Limited Capacity (Demo)' | 'Operational' | 'Temporarily Closed' | 'Status Unconfirmed';
  suitableFor: HazardType[];
  floodSafeElevation: boolean;
  coolingAvailable: boolean;
  sourceLabel: string;
  isDemoData: boolean;
}

export type SharingStatus = 'live' | 'paused' | 'stopped';
export type SafetyStatusBadge = 'safe' | 'need-help' | 'unknown';

export interface FamilyMember {
  id: string;
  name: string;
  relationship: string;
  inviteStatus: 'accepted' | 'pending-sent' | 'pending-received';
  sharingStatus: SharingStatus;
  locationFreshness: 'live' | 'outdated' | 'unavailable';
  safetyStatus: SafetyStatusBadge;
  lat?: number;
  lng?: number;
  areaName?: string;
  lastUpdated?: string;
  statusNote?: string;
  isDemoData?: boolean;
}

export interface FamilyCircle {
  name: string;
  inviteCode: string;
  yourSharingStatus: SharingStatus;
  yourSafetyStatus: SafetyStatusBadge;
  members: FamilyMember[];
}

export type ResourceCategory =
  | 'Drinking water'
  | 'Food'
  | 'Medicines'
  | 'Mobile chargers'
  | 'Power banks'
  | 'Electricity or lighting support'
  | 'Blankets'
  | 'Clothing'
  | 'Basic emergency supplies'
  | 'Other assistance';

export type AssistanceRequestStatus =
  | 'Request submitted'
  | 'Searching for assistance'
  | 'Match found'
  | 'Connection accepted'
  | 'Assistance completed';

export interface ResourceOffer {
  id: string;
  providerName: string;
  category: ResourceCategory;
  itemName: string;
  quantity: string;
  areaName: string;
  lat: number;
  lng: number;
  distanceKm: number;
  availability: string;
  contactPreference: 'In-app message only' | 'Masked callback request';
  validUntil: string;
  verifiedSource: 'Community submitted' | 'Verified volunteer (Demo)';
  isDemoData: boolean;
}

export interface ResourceRequest {
  id: string;
  requesterName: string;
  category: ResourceCategory;
  description: string;
  areaName: string;
  lat: number;
  lng: number;
  urgency: 'Normal' | 'Urgent' | 'Critical';
  status: AssistanceRequestStatus;
  matchedOfferId?: string;
  connectionState?: 'none' | 'requested' | 'accepted' | 'declined';
  messages: Array<{ id: string; sender: string; text: string; time: string }>;
  flaggedSuspicious?: boolean;
  createdAt: string;
}

export type RelayStatus =
  | 'SOS created'
  | 'Waiting for connection'
  | 'Received by a nearby participant'
  | 'Relayed'
  | 'Delivered to coordinator'
  | 'Acknowledged';

export interface RelayHopEntry {
  step: number;
  actor: string;
  status: RelayStatus;
  time: string;
  note: string;
}

export interface RelayEmergencyRequest {
  id: string;
  requesterName: string;
  message: string;
  category: 'Flood Rescue' | 'Medical Help' | 'Trapped / Stranded' | 'Fire / Hazard' | 'Supply Emergency' | 'General SOS';
  locationLabel: string;
  lat?: number;
  lng?: number;
  createdAt: string;
  updatedAt: string;
  relayStatus: RelayStatus;
  hopCount: number;
  acknowledged: boolean;
  coordinatorNote?: string;
  assignedUnit?: string;
  responseState?: 'Awaiting Review' | 'Team Assigned' | 'Assistance En Route' | 'Resolved';
  timeline: RelayHopEntry[];
  isDemoData?: boolean;
  queuedLocally?: boolean;
}

export type ChecklistStatus = 'functional' | 'needs-attention' | 'pending' | 'unavailable';

export type BuildingCheckCategory =
  | 'Fire Safety'
  | 'Emergency Preparedness'
  | 'Water & Flood Preparedness'
  | 'General Safety';

export interface BuildingCheckItem {
  id: string;
  category: BuildingCheckCategory;
  label: string;
  status: ChecklistStatus;
  note: string;
  correctiveAction: string;
}

export interface BuildingInspectionRecord {
  id: string;
  date: string;
  scheduledBy: string;
  areas: string[];
  status: 'Scheduled' | 'In Progress' | 'Completed';
  verificationType: 'Self-reported' | 'Professionally verified (Demo)';
  summary: string;
  completedChecks: number;
  pendingChecks: number;
  issuesCount: number;
}

export interface BuildingProfile {
  id: string;
  name: string;
  address: string;
  floors: number;
  units: number;
  representativeName: string;
  representativeRole: string;
  emergencyContact: string;
  joinCode: string;
  joinedAsResident: boolean;
  isManagementAuthorised: boolean;
  nextInspectionDate: string;
  latestUpdate: string;
  verificationType: 'Self-reported' | 'Professionally verified (Demo)';
  checklist: BuildingCheckItem[];
  inspections: BuildingInspectionRecord[];
}

export interface FundContribution {
  id: string;
  amount: number;
  date: string;
  note: string;
  kind: 'deposit' | 'withdrawal';
}

export interface EmergencyFundState {
  targetAmount: number;
  monthlyReminderAmount: number;
  reminderDayOfMonth: number;
  reminderFrequency: 'Monthly' | 'Bi-weekly' | 'Quarterly';
  reminderChannel: 'In-app' | 'Browser Push';
  remindersEnabled: boolean;
  contributions: FundContribution[];
}

export interface AdminAlertProposal {
  id: string;
  title: string;
  sourceType: 'AI-identified draft' | 'Community report' | 'Building update';
  hazardType: HazardType;
  locationLabel: string;
  riskLevel: RiskLevel;
  message: string;
  status: 'Pending Approval' | 'Approved & Published' | 'Rejected';
  createdAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface AdminIncidentReport {
  id: string;
  title: string;
  category: string;
  locationLabel: string;
  source: string;
  status: 'Unverified' | 'Verified' | 'Rejected' | 'Resolved';
  reportedAt: string;
  updatedBy?: string;
}

export interface AdminCoordinator {
  id: string;
  name: string;
  role: string;
  area: string;
  status: 'Active' | 'Revoked';
  addedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  detail: string;
}



