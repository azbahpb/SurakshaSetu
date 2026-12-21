export type DisasterAnswerMode =
  | 'FLOOD MODE'
  | 'CYCLONE MODE'
  | 'EARTHQUAKE MODE'
  | 'HEATWAVE MODE'
  | 'FIRE MODE'
  | 'GENERAL';

export interface KnowledgeDocument {
  id: string;
  title: string;
  publisher: string;
  url: string;
  updatedDate: string;
  mode: DisasterAnswerMode;
  category: string;
  keywords: string[];
  section: string;
  content: string;
  sourceType: 'Official Reference';
}

export interface RetrievedCitation {
  id: string;
  title: string;
  publisher: string;
  url: string;
  section: string;
  updatedDate: string;
  sourceType: 'Official Reference';
  relevanceScore: number;
}

/**
 * Curated India Disaster Preparedness Knowledge Base grounded in public
 * guidance from NDMA, NDRF, IMD, CWC, INCOIS, and MoHFW.
 * Never claims live alert status — provides verified preparedness reference passages.
 */
export const INDIA_DISASTER_KNOWLEDGE_BASE: KnowledgeDocument[] = [
  {
    id: 'ndma-flood-safety',
    title: 'Floods & Flash Floods — Citizen Safety Guidelines',
    publisher: 'NDMA (National Disaster Management Authority)',
    url: 'https://ndma.gov.in/Natural-Hazards/Floods',
    updatedDate: '2025',
    mode: 'FLOOD MODE',
    category: 'Floods & Flash Floods',
    keywords: ['flood', 'flash', 'waterlog', 'waterlogging', 'rain', 'heavy rain', 'inundat', 'drain', 'overflow', 'submerge', 'baadh', 'paani', 'बारिश', 'बाढ़', 'पाणी', 'पूर'],
    section: 'Immediate Action & Evacuation',
    content:
      'Move immediately to higher ground or upper floors if water begins entering roads or buildings. Do not walk, swim, or drive through moving floodwater—just 15 cm of fast water can knock an adult down and 30 cm can sweep a vehicle away. Switch off the main electricity supply and gas valve before leaving if safe to do so. Stay away from fallen power lines, transformers, open manholes, and weak walls. Keep a waterproof bag with drinking water, dry food, medicines, torch, charged phone, power bank, and copies of important documents. Boil or chlorinate drinking water after floods.',
    sourceType: 'Official Reference',
  },
  {
    id: 'cwc-flood-elderly',
    title: 'Flood Preparedness for Vulnerable & Elderly Residents',
    publisher: 'NDMA / NDRF Community Preparedness',
    url: 'https://ndma.gov.in',
    updatedDate: '2025',
    mode: 'FLOOD MODE',
    category: 'Vulnerable Care',
    keywords: ['elderly', 'old', 'senior', 'disabled', 'wheelchair', 'child', 'baby', 'pregnant', 'patient', 'medicine', 'buurg', 'बजुर्ग', 'वृद्ध', 'अपंग'],
    section: 'Assisted Evacuation & Care',
    content:
      'Prioritise moving elderly residents, children, pregnant women, and persons with disabilities early—before road water deepens. Keep at least 7 days of essential prescription medicines, spectacles, mobility aids, and medical records in a waterproof pouch. Inform a nearby neighbour or building coordinator if assisted lifting is needed, and dial 112 or 108 immediately if someone is trapped or requires medical support.',
    sourceType: 'Official Reference',
  },
  {
    id: 'imd-cyclone-prep',
    title: 'Cyclone Safety & Coastal Evacuation Advisory',
    publisher: 'India Meteorological Department (IMD) & NDMA',
    url: 'https://ndma.gov.in/Natural-Hazards/Cyclone',
    updatedDate: '2025',
    mode: 'CYCLONE MODE',
    category: 'Cyclones',
    keywords: ['cyclone', 'storm', 'hurricane', 'typhoon', 'wind', 'gale', 'coast', 'maharashtra', 'odisha', 'gujarat', 'tamil nadu', 'bengal', 'toofan', 'chakrawat', 'तूफान', 'चक्रीवादळ'],
    section: 'Before, During & After a Cyclone',
    content:
      'Before landfall: secure loose rooftop items, boards, and shutters; charge phones and power banks; store drinking water and ready-to-eat food; evacuate promptly to designated cyclone shelters when authorities issue warnings. During the cyclone: stay indoors away from glass windows and doors, switch off electrical appliances, and do not go outside during a brief calm (it may be the eye of the storm). After the cyclone: watch for snapped power lines, damaged structures, and contaminated water; wait for official all-clear updates.',
    sourceType: 'Official Reference',
  },
  {
    id: 'ndma-earthquake',
    title: 'Earthquake Safety — Drop, Cover, and Hold On',
    publisher: 'NDMA (National Disaster Management Authority)',
    url: 'https://ndma.gov.in/Natural-Hazards/Earthquakes',
    updatedDate: '2025',
    mode: 'EARTHQUAKE MODE',
    category: 'Earthquakes',
    keywords: ['earthquake', 'quake', 'tremor', 'shaking', 'seismic', 'bhookamp', 'bhukamp', 'भूकंप', 'झटके'],
    section: 'During Shaking & Aftershocks',
    content:
      'During shaking: DROP to your hands and knees, take COVER under a sturdy table or desk protecting your head and neck, and HOLD ON until shaking stops. Stay away from glass windows, mirrors, heavy shelves, and hanging fixtures. Do NOT use elevators and do NOT rush toward staircases while shaking is active. If outdoors, move to an open area away from buildings, trees, streetlights, and power lines. After shaking stops: exit calmly using stairs, check for gas leaks or structural cracks, and expect aftershocks.',
    sourceType: 'Official Reference',
  },
  {
    id: 'ndma-heatwave',
    title: 'Heatwave Action Plan & Heatstroke Recognition',
    publisher: 'NDMA & Ministry of Health and Family Welfare (MoHFW)',
    url: 'https://ndma.gov.in/Natural-Hazards/Heat-Wave',
    updatedDate: '2025',
    mode: 'HEATWAVE MODE',
    category: 'Heatwaves',
    keywords: ['heat', 'heatwave', 'hot', 'sun', 'loo', 'dehydrat', 'heatstroke', 'sunstroke', 'summer', 'temperature', 'garmi', 'गर्मी', 'लू', 'उष्माघात'],
    section: 'Hydration & Heatstroke First Aid',
    content:
      'Avoid strenuous outdoor activity between 12:00 PM and 4:00 PM. Drink water regularly even if not thirsty; use ORS, lemon water, buttermilk, or coconut water. Wear light-coloured, loose cotton clothing and cover your head outdoors. Warning signs of heatstroke include high body temperature, confusion, dizziness, dry hot skin, nausea, or fainting. Heatstroke is a medical emergency—move the person to shade immediately, loosen clothing, apply cool wet cloths/fan air, and call 108 or 112 right away.',
    sourceType: 'Official Reference',
  },
  {
    id: 'ndma-fire-safety',
    title: 'Fire Emergency & Smoke Evacuation Procedures',
    publisher: 'NDMA / State Fire Services Guidance',
    url: 'https://ndma.gov.in',
    updatedDate: '2025',
    mode: 'FIRE MODE',
    category: 'Fire Emergencies',
    keywords: ['fire', 'smoke', 'burn', 'extinguisher', 'flame', 'spark', 'cylinder', 'lpg', 'short circuit', 'aag', 'आग', 'धुआं', 'धूर'],
    section: 'Evacuation & Smoke Protection',
    content:
      'Alert everyone nearby, activate the fire alarm, and evacuate immediately using stairs—NEVER use lifts/elevators. Stay low beneath smoke where cleaner air remains and cover your nose and mouth with a damp cloth. Check closed doors with the back of your hand before opening; if hot, keep shut and use an alternate exit. Call 101 (Fire) or 112 immediately once outside. For small electrical fires, never throw water—use a CO2 or ABC dry-chemical extinguisher only if safe.',
    sourceType: 'Official Reference',
  },
  {
    id: 'ndma-electrical-hazard',
    title: 'Fallen Power Lines & Electrical Hazard Safety',
    publisher: 'NDMA Public Safety Advisory',
    url: 'https://ndma.gov.in',
    updatedDate: '2025',
    mode: 'GENERAL',
    category: 'Electrical Hazards',
    keywords: ['electric', 'electricity', 'wire', 'pole', 'shock', 'transformer', 'spark', 'power line', 'fallen pole', 'cable', 'करंट', 'खंभा', 'वीज'],
    section: 'Public Isolation & Reporting',
    content:
      'Keep at least 10 metres away from any fallen electrical pole, dangling wire, or sparking transformer—especially if the ground is wet or puddles are present. Do not touch metal gates, poles, or vehicles in contact with downed lines. Warn passers-by calmly to keep away, turn off your building main breaker if flooding approaches indoor sockets, and immediately report the location to 112 and the local electricity board helpline.',
    sourceType: 'Official Reference',
  },
  {
    id: 'ndma-air-pollution',
    title: 'Severe Air Pollution & Respiratory Precautions',
    publisher: 'MoHFW & CPCB Air Quality Guidance',
    url: 'https://cpcb.nic.in',
    updatedDate: '2025',
    mode: 'GENERAL',
    category: 'Air Pollution',
    keywords: ['aqi', 'pollution', 'smog', 'dust', 'smoke', 'pm2.5', 'pm10', 'asthma', 'breath', 'mask', 'air quality', 'pradushan', 'प्रदूषण', 'हवा'],
    section: 'Daily Protective Actions',
    content:
      'During Poor, Very Poor, or Severe AQI conditions, reduce prolonged or heavy outdoor exertion—especially for children, older adults, pregnant women, and people with asthma, heart, or lung conditions. Wear a well-fitted N95/N99 mask outdoors rather than cloth masks. Keep doors and windows closed during peak traffic/smog hours and run indoor air filtration if available. Keep prescribed inhalers accessible and seek medical care for breathlessness or chest discomfort.',
    sourceType: 'Official Reference',
  },
  {
    id: 'ndma-drought-water',
    title: 'Drought, Water Scarcity & Safe Drinking Water',
    publisher: 'NDMA & Jal Shakti / MoHFW',
    url: 'https://ndma.gov.in/Natural-Hazards/Drought',
    updatedDate: '2025',
    mode: 'GENERAL',
    category: 'Drought & Water Safety',
    keywords: ['drought', 'water scarcity', 'dry', 'tanker', 'drinking water', 'contamination', 'boil', 'chlorine', 'waterborne', 'maharashtra', 'nashik', 'सूखा', 'दुष्काळ', 'पाणीटंचाई'],
    section: 'Water Conservation & Purification',
    content:
      'Store clean drinking water in covered, food-grade containers and check household taps/pipes promptly for leaks. Treat uncertain drinking water by rolling-boil for at least 1 minute or using approved chlorination tablets before consumption. During acute drought periods, follow municipal tanker schedules, reuse greywater safely for cleaning/plants where appropriate, and keep oral rehydration salts (ORS) ready.',
    sourceType: 'Official Reference',
  },
  {
    id: 'ndma-emergency-kit',
    title: 'Essential Household Emergency Kit & Family Plan',
    publisher: 'NDMA (National Disaster Management Authority)',
    url: 'https://ndma.gov.in',
    updatedDate: '2025',
    mode: 'GENERAL',
    category: 'Emergency Preparedness',
    keywords: ['kit', 'go-bag', 'pack', 'supplies', 'prepare', 'emergency bag', 'first aid', 'document', 'plan', 'torch', 'किट', 'साहित्य', 'तयारी'],
    section: '72-Hour Go-Bag Checklist',
    content:
      'Pack an easy-to-carry waterproof bag with: drinking water (3L per person per day for 3 days), dry non-perishable food, first-aid kit (bandages, antiseptic, ORS, pain relief), 7 days of essential prescription medicines, torch with spare batteries, fully charged power bank, whistle, radio, spare cash, warm blanket/rain poncho, N95 masks, hygiene items, and waterproof copies of IDs, insurance, and emergency contacts written on paper.',
    sourceType: 'Official Reference',
  },
  {
    id: 'incois-tsunami',
    title: 'Tsunami Warning & Coastal High-Ground Action',
    publisher: 'INCOIS (Indian National Centre for Ocean Information Services)',
    url: 'https://tsunami.incois.gov.in',
    updatedDate: '2025',
    mode: 'CYCLONE MODE',
    category: 'Tsunamis',
    keywords: ['tsunami', 'sea', 'ocean', 'wave', 'shore', 'recede', 'सुनामी'],
    section: 'Coastal Evacuation',
    content:
      'If you feel strong coastal shaking or notice the sea suddenly receding unusually far, move immediately to high ground or inland without waiting for an official siren. Do not go to beaches to watch waves. Follow INCOIS and district disaster authority updates before returning to coastal areas, as multiple dangerous waves can arrive hours apart.',
    sourceType: 'Official Reference',
  },
  {
    id: 'ndma-lightning-landslide',
    title: 'Lightning, Severe Storms & Landslide Precautions',
    publisher: 'NDMA & IMD',
    url: 'https://ndma.gov.in',
    updatedDate: '2025',
    mode: 'GENERAL',
    category: 'Lightning & Landslides',
    keywords: ['lightning', 'thunder', 'thunderstorm', 'landslide', 'mudslide', 'hill', 'slope', 'rockfall', 'bijli', 'बिजली', 'दरड'],
    section: 'Shelter & Slope Safety',
    content:
      'During lightning, move indoors into a sturdy building away from windows and plumbing; never shelter under isolated tall trees, poles, or open metallic sheds. If trapped outdoors in an open area, crouch low with feet together. In hilly regions during heavy rain, watch for cracking ground, tilting trees, or muddy runoff—move laterally away from landslide paths and follow official road closure notices.',
    sourceType: 'Official Reference',
  },
  {
    id: 'ndma-building-collapse',
    title: 'Building Collapse, Chemical Exposure & Road Safety',
    publisher: 'NDMA / NDRF Public Safety',
    url: 'https://ndma.gov.in',
    updatedDate: '2025',
    mode: 'GENERAL',
    category: 'Public Safety',
    keywords: ['collapse', 'debris', 'trapped', 'chemical', 'gas leak', 'ammonia', 'accident', 'crash', 'blood', 'injury', 'बिल्डिंग', 'अपघात', 'गैस'],
    section: 'Immediate Response & Calling 112',
    content:
      'For a gas leak or chemical smell: do not switch electrical lights on or off, cover mouth/nose with a damp cloth, move upwind into fresh air, and call 112/101. If trapped under debris after a collapse, cover your mouth against dust and tap rhythmically on a pipe or wall rather than shouting continuously to preserve air and energy. For road accidents, keep the scene safe from oncoming traffic, call 108/112, and avoid moving injured people with suspected neck/spine injury unless there is immediate fire danger.',
    sourceType: 'Official Reference',
  },
];

export function retrieveDisasterKnowledge(query: string, topK = 3): {
  mode: DisasterAnswerMode;
  passages: KnowledgeDocument[];
  citations: RetrievedCitation[];
} {
  const normalized = query.toLowerCase();
  const scored = INDIA_DISASTER_KNOWLEDGE_BASE.map((doc) => {
    let score = 0;
    for (const kw of doc.keywords) {
      if (normalized.includes(kw.toLowerCase())) {
        score += kw.length >= 6 ? 3 : 2;
      }
    }
    if (normalized.includes(doc.category.toLowerCase())) score += 4;
    if (normalized.includes(doc.title.toLowerCase().slice(0, 12))) score += 2;
    return { doc, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const selected = scored.slice(0, topK);
  const topMode: DisasterAnswerMode = selected[0]?.doc.mode || 'GENERAL';

  return {
    mode: topMode,
    passages: selected.map((s) => s.doc),
    citations: selected.map((s) => ({
      id: s.doc.id,
      title: s.doc.title,
      publisher: s.doc.publisher,
      url: s.doc.url,
      section: s.doc.section,
      updatedDate: s.doc.updatedDate,
      sourceType: s.doc.sourceType,
      relevanceScore: s.score,
    })),
  };
}
