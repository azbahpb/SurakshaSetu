import type { BuildingCheckItem, BuildingProfile, EmergencyFundState } from '../types/suraksha';

export const DEFAULT_BUILDING_CHECKLIST: BuildingCheckItem[] = [
  // Fire Safety
  { id: 'fire-1', category: 'Fire Safety', label: 'Fire extinguishers', status: 'functional', note: 'Pressure checked on lobby and staircase landings.', correctiveAction: '' },
  { id: 'fire-2', category: 'Fire Safety', label: 'Fire alarms', status: 'functional', note: 'Manual call points accessible on all floors.', correctiveAction: '' },
  { id: 'fire-3', category: 'Fire Safety', label: 'Smoke detectors', status: 'pending', note: 'Scheduled for next floor-by-floor review.', correctiveAction: 'Test detectors in basement and electrical room.' },
  { id: 'fire-4', category: 'Fire Safety', label: 'Emergency exits', status: 'needs-attention', note: 'One stairwell landing had stored boxes reported.', correctiveAction: 'Clear obstruction and post reminder notice.' },
  { id: 'fire-5', category: 'Fire Safety', label: 'Fire safety instructions', status: 'functional', note: 'Printed instructions displayed near lifts.', correctiveAction: '' },

  // Emergency Preparedness
  { id: 'em-1', category: 'Emergency Preparedness', label: 'First-aid kits', status: 'functional', note: 'Available at security desk.', correctiveAction: '' },
  { id: 'em-2', category: 'Emergency Preparedness', label: 'Emergency contact display', status: 'functional', note: '112, 108, 101, 1078 & committee numbers posted.', correctiveAction: '' },
  { id: 'em-3', category: 'Emergency Preparedness', label: 'Emergency lighting', status: 'needs-attention', note: 'Two corridor backup bulbs dimmed during drill.', correctiveAction: 'Replace battery packs on Floors 3 and 5.' },
  { id: 'em-4', category: 'Emergency Preparedness', label: 'Backup power arrangements', status: 'functional', note: 'Generator supports lifts and common lighting.', correctiveAction: '' },
  { id: 'em-5', category: 'Emergency Preparedness', label: 'Evacuation plans', status: 'pending', note: 'Drafting updated floor maps for ground exit.', correctiveAction: 'Print laminated maps for every wing.' },
  { id: 'em-6', category: 'Emergency Preparedness', label: 'Assembly points', status: 'functional', note: 'Open front courtyard marked as assembly point.', correctiveAction: '' },

  // Water & Flood Preparedness
  { id: 'wf-1', category: 'Water & Flood Preparedness', label: 'Drainage condition', status: 'needs-attention', note: 'North gate grating needs seasonal leaf clearing.', correctiveAction: 'Schedule pre-monsoon de-silting.' },
  { id: 'wf-2', category: 'Water & Flood Preparedness', label: 'Water storage', status: 'functional', note: 'Overhead & underground tanks cleaned quarterly.', correctiveAction: '' },
  { id: 'wf-3', category: 'Water & Flood Preparedness', label: 'Flood preparedness measures', status: 'pending', note: 'Reviewing sandbag / barrier placement for parking ramp.', correctiveAction: 'Confirm pump servicing date.' },
  { id: 'wf-4', category: 'Water & Flood Preparedness', label: 'Water supply contingency arrangements', status: 'functional', note: 'Verified tanker vendor number recorded.', correctiveAction: '' },

  // General Safety
  { id: 'gs-1', category: 'General Safety', label: 'Staircases and exit routes', status: 'functional', note: 'Handrails sturdy and well-marked.', correctiveAction: '' },
  { id: 'gs-2', category: 'General Safety', label: 'Common-area lighting', status: 'functional', note: 'Lobby and parking lights operational.', correctiveAction: '' },
  { id: 'gs-3', category: 'General Safety', label: 'Emergency signage', status: 'pending', note: 'Adding glow-in-the-dark floor exit arrows.', correctiveAction: 'Install signage on Floors 1–7.' },
  { id: 'gs-4', category: 'General Safety', label: 'Accessibility arrangements', status: 'functional', note: 'Ramp at main entrance kept clear.', correctiveAction: '' },
];

export const DEFAULT_BUILDING: BuildingProfile = {
  id: 'bldg-demo-1',
  name: 'Sahyadri Residency Co-op Society (Demo)',
  address: '14 Link Road, Sector 4',
  floors: 8,
  units: 48,
  representativeName: 'Meenakshi Kulkarni',
  representativeRole: 'Society Secretary',
  emergencyContact: 'Security Desk · +91 98000 00100 (Demo)',
  joinCode: 'BLDG-704',
  joinedAsResident: true,
  isManagementAuthorised: false,
  nextInspectionDate: new Date(Date.now() + 6 * 86400000).toISOString().slice(0, 10),
  latestUpdate:
    'Building management has scheduled an upcoming preparedness review covering Fire Safety, Emergency Lighting, and Monsoon Drainage.',
  verificationType: 'Self-reported',
  checklist: DEFAULT_BUILDING_CHECKLIST,
  inspections: [
    {
      id: 'insp-1',
      date: new Date(Date.now() + 6 * 86400000).toISOString().slice(0, 10),
      scheduledBy: 'Meenakshi Kulkarni (Secretary)',
      areas: ['Fire Safety', 'Emergency Preparedness', 'Water & Flood Preparedness', 'General Safety'],
      status: 'Scheduled',
      verificationType: 'Self-reported',
      summary: 'Proactive quarterly checkup of essential emergency facilities and exit routes.',
      completedChecks: 12,
      pendingChecks: 7,
      issuesCount: 3,
    },
    {
      id: 'insp-0',
      date: new Date(Date.now() - 92 * 86400000).toISOString().slice(0, 10),
      scheduledBy: 'Society Committee',
      areas: ['Fire Safety', 'Water & Flood Preparedness'],
      status: 'Completed',
      verificationType: 'Self-reported',
      summary: 'Overhead water tanks flushed and lobby fire extinguisher gauges inspected.',
      completedChecks: 19,
      pendingChecks: 0,
      issuesCount: 0,
    },
  ],
};

export const DEFAULT_EMERGENCY_FUND: EmergencyFundState = {
  targetAmount: 25000,
  monthlyReminderAmount: 500,
  reminderDayOfMonth: 5,
  reminderFrequency: 'Monthly',
  reminderChannel: 'In-app',
  remindersEnabled: true,
  contributions: [
    {
      id: 'fc-1',
      amount: 1500,
      date: new Date(Date.now() - 32 * 86400000).toISOString().slice(0, 10),
      note: 'Initial self-tracked emergency reserve (Demo)',
      kind: 'deposit',
    },
    {
      id: 'fc-2',
      amount: 500,
      date: new Date(Date.now() - 5 * 86400000).toISOString().slice(0, 10),
      note: 'Monthly top-up (user-entered)',
      kind: 'deposit',
    },
  ],
};

const P4_KEYS = {
  building: 'surakshasetu_p4_building_v1',
  fund: 'surakshasetu_p4_emergency_fund_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export const phase4Storage = {
  loadBuilding: () => readJson<BuildingProfile>(P4_KEYS.building, DEFAULT_BUILDING),
  saveBuilding: (b: BuildingProfile) => writeJson(P4_KEYS.building, b),
  loadFund: () => readJson<EmergencyFundState>(P4_KEYS.fund, DEFAULT_EMERGENCY_FUND),
  saveFund: (f: EmergencyFundState) => writeJson(P4_KEYS.fund, f),
};
