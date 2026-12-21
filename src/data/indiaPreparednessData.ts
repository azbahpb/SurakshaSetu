import type { HazardType, RiskLevel } from '../types/suraksha';

export interface RegionalIndiaPulseItem {
  id: string;
  regionLabel: string;
  city: string;
  state: string;
  lat: number;
  lng: number;
  focusHazard: HazardType;
  riskLevel: RiskLevel;
  summary: string;
  statusTag: 'Demonstration data';
}

export const INDIA_REGIONAL_PULSE: RegionalIndiaPulseItem[] = [
  {
    id: 'ind-delhi',
    regionLabel: 'North India',
    city: 'New Delhi',
    state: 'Delhi NCR',
    lat: 28.6139,
    lng: 77.209,
    focusHazard: 'air-pollution',
    riskLevel: 'high',
    summary: 'Seasonal heatwaves & severe AQI spike monitoring corridor.',
    statusTag: 'Demonstration data',
  },
  {
    id: 'ind-nashik',
    regionLabel: 'North Maharashtra',
    city: 'Nashik',
    state: 'Maharashtra',
    lat: 19.9975,
    lng: 73.7898,
    focusHazard: 'drought',
    riskLevel: 'moderate',
    summary: 'Water scarcity awareness & erratic rainfall readiness.',
    statusTag: 'Demonstration data',
  },
  {
    id: 'ind-mumbai',
    regionLabel: 'West Coast',
    city: 'Mumbai',
    state: 'Maharashtra',
    lat: 19.076,
    lng: 72.8777,
    focusHazard: 'flood',
    riskLevel: 'high',
    summary: 'Monsoon flash-flood & coastal high-tide watch zones.',
    statusTag: 'Demonstration data',
  },
  {
    id: 'ind-chennai',
    regionLabel: 'South Coast',
    city: 'Chennai',
    state: 'Tamil Nadu',
    lat: 13.0827,
    lng: 80.2707,
    focusHazard: 'severe-weather',
    riskLevel: 'moderate',
    summary: 'Bay of Bengal cyclone & heavy coastal rain preparedness.',
    statusTag: 'Demonstration data',
  },
  {
    id: 'ind-kolkata',
    regionLabel: 'East India',
    city: 'Kolkata',
    state: 'West Bengal',
    lat: 22.5726,
    lng: 88.3639,
    focusHazard: 'severe-weather',
    riskLevel: 'moderate',
    summary: 'Cyclone track & riverine drainage alert awareness.',
    statusTag: 'Demonstration data',
  },
];

export interface OfflineMedicalStore {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  hours: string;
  notes: string;
  lat: number;
  lng: number;
  isDemoData: boolean;
}

export const OFFLINE_MEDICAL_STORES: OfflineMedicalStore[] = [
  {
    id: 'med-1',
    name: 'Apollo Pharmacy 24×7 (Sample Directory)',
    city: 'Mumbai',
    address: 'Near KEM / Parel Hospital Road, Central Mumbai',
    phone: '1860-500-0101',
    hours: '24 Hours · 7 Days',
    notes: 'Emergency medicines, ORS, insulin cold chain, basic first-aid.',
    lat: 19.0022,
    lng: 72.8417,
    isDemoData: true,
  },
  {
    id: 'med-2',
    name: 'Jan Aushadhi / District Hospital Counter (Sample)',
    city: 'New Delhi',
    address: 'AIIMS & Safdarjung Hospital Perimeter, New Delhi',
    phone: '1800-180-8080',
    hours: '24 Hours · Emergency Counter',
    notes: 'Essential affordable generic medicines & emergency prescriptions.',
    lat: 28.5672,
    lng: 77.21,
    isDemoData: true,
  },
  {
    id: 'med-3',
    name: 'Civil Hospital 24×7 Medical Store (Sample)',
    city: 'Nashik',
    address: 'Trimbak Road, Opposite District Civil Hospital, Nashik',
    phone: '0253-257-6106',
    hours: '24 Hours · 7 Days',
    notes: 'Night emergency pharmacy, trauma dressing supplies, dehydration kits.',
    lat: 20.0029,
    lng: 73.7717,
    isDemoData: true,
  },
  {
    id: 'med-4',
    name: 'MedPlus 24×7 Emergency Pharmacy (Sample)',
    city: 'Bengaluru',
    address: 'MG Road / Shivajinagar Medical Corridor, Bengaluru',
    phone: '040-6700-6700',
    hours: '24 Hours · 7 Days',
    notes: 'Respiratory inhalers, masks, cardiac & paediatric emergency stock.',
    lat: 12.9766,
    lng: 77.5993,
    isDemoData: true,
  },
];

export const INDIA_NATIONAL_HELPLINES = [
  { label: 'All-in-One Emergency', number: '112', desc: 'Police, Fire & Ambulance nationwide' },
  { label: 'Ambulance / Medical', number: '108', desc: 'Free emergency medical transport' },
  { label: 'Fire Brigade', number: '101', desc: 'Fire & rescue services' },
  { label: 'NDMA Disaster Helpline', number: '1078', desc: 'National Disaster Management Authority' },
  { label: 'Police Control Room', number: '100', desc: 'Immediate law & rescue assistance' },
  { label: 'Women Helpline', number: '181', desc: '24×7 safety & support' },
  { label: 'Child Helpline', number: '1098', desc: 'Emergency assistance for children' },
  { label: 'Senior Citizen Helpline', number: '14567', desc: 'Support for elderly citizens (Elderline)' },
];
