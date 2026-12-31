import type { BeninCommuneRef, DistrictDef, LandmarkDef } from '../types';

export const WORLD_PLAY_RADIUS = 175;
export const TERRAIN_SIZE = 1320;

export const KANDI_DISTRICTS: DistrictDef[] = [
  {
    id: 'centre',
    name: 'Centre-ville',
    description: 'Carrefour principal de la RNIE 2 et artères commerçantes.',
    x: 0,
    z: 0,
    radius: 36,
    color: '#e5a93b',
  },
  {
    id: 'quartier_depart',
    name: 'Quartier Résidentiel Ouest',
    description: 'Concessions familiales paisibles proches de l’axe principal.',
    x: -38,
    z: -38,
    radius: 36,
    color: '#c97a4a',
  },
  {
    id: 'grand_marche',
    name: 'Grand Marché',
    description: 'Cœur commerçant de Kandi, étals colorés et négociants locaux.',
    x: 38,
    z: -38,
    radius: 38,
    color: '#d9534f',
  },
  {
    id: 'zone_admin',
    name: 'Zone Administrative',
    description: 'Bâtiments publics, bureaux locaux et esplanade arborée.',
    x: 38,
    z: 38,
    radius: 36,
    color: '#1b5e3f',
  },
  {
    id: 'station_quartier',
    name: 'Carrefour Station-Service',
    description: 'Point de ravitaillement, boutiques et passage des voyageurs.',
    x: -38,
    z: 38,
    radius: 36,
    color: '#2e86ab',
  },
  {
    id: 'gare_routiere',
    name: 'Gare Routière & Atelier',
    description: 'Station des taxis, camionnettes et vente de véhicules.',
    x: -108,
    z: -38,
    radius: 40,
    color: '#9c6644',
  },
  {
    id: 'centre_sante',
    name: 'Quartier du Centre de Santé',
    description: 'Établissement sanitaire et habitations alentour.',
    x: -108,
    z: 38,
    radius: 38,
    color: '#4ea8de',
  },
  {
    id: 'ecole',
    name: 'Quartier de l’École',
    description: 'École primaire, cour de récréation et ruelles en latérite.',
    x: 108,
    z: -38,
    radius: 38,
    color: '#6b9080',
  },
  {
    id: 'peripherie_est',
    name: 'Périphérie Est',
    description: 'Concessions résidentielles et pistes vers les villages voisins.',
    x: 108,
    z: 38,
    radius: 42,
    color: '#a47148',
  },
  {
    id: 'peripherie_sud',
    name: 'Périphérie Sud',
    description: 'Sortie RNIE 2 vers Gogounou et Parakou.',
    x: 0,
    z: -115,
    radius: 52,
    color: '#b08968',
  },
  {
    id: 'peripherie_nord',
    name: 'Périphérie Nord',
    description: 'Sortie RNIE 2 vers Angaradébou et Malanville.',
    x: 0,
    z: 125,
    radius: 56,
    color: '#b08968',
  },
  {
    id: 'route_nord',
    name: 'Corridor RNIE 2 (Nord)',
    description: 'Axe national Kandi — Malanville bordé de savane et de champs.',
    x: 0,
    z: 270,
    radius: 82,
    color: '#7f915e',
  },
  {
    id: 'angaradebou',
    name: 'Village d’Angaradébou',
    description: 'Localité réelle de la commune de Kandi sur la route de Malanville.',
    x: 0,
    z: 382,
    radius: 58,
    color: '#c4834b',
  },
  {
    id: 'poste_guene',
    name: 'Poste de Guéné (RNIE 2)',
    description: 'Extension nord vers Guéné et Malanville — aire de repos et transit.',
    x: 0,
    z: 520,
    radius: 52,
    color: '#6b8f55',
  },
];

export const KANDI_LANDMARKS: LandmarkDef[] = [
  { id: 'home', name: 'Maison familiale', category: 'home', x: -30, z: -26, radius: 9 },
  { id: 'market', name: 'Grand Marché', category: 'market', x: 38, z: -38, radius: 14 },
  { id: 'fuel', name: 'Station-Service', category: 'fuel', x: -34, z: 32, radius: 12 },
  { id: 'admin', name: 'Zone Administrative', category: 'admin', x: 36, z: 36, radius: 12 },
  { id: 'school', name: 'École Primaire', category: 'school', x: 108, z: -34, radius: 12 },
  { id: 'health', name: 'Centre de Santé', category: 'health', x: -108, z: 34, radius: 12 },
  { id: 'station', name: 'Gare Routière', category: 'station', x: -108, z: -34, radius: 13 },
  { id: 'shop_market', name: 'Épicerie & Boutique', category: 'shop', x: 16, z: -22, radius: 7 },
  { id: 'garage', name: 'Garage & Concession', category: 'garage', x: -94, z: -20, radius: 9 },
  { id: 'angaradebou_relais', name: 'Relais d’Angaradébou', category: 'market', x: 16, z: 376, radius: 14 },
  { id: 'borne_guene', name: 'Borne de Guéné', category: 'station', x: 0, z: 520, radius: 16 },
];

export interface RoadSegmentDef {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  paved: boolean;
  label?: string;
}

export const KANDI_ROADS: RoadSegmentDef[] = [
  // RNIE 2 main highway North-South (extends north to Angaradébou & Guéné toward Malanville)
  { x1: 0, z1: -260, x2: 0, z2: 580, width: 14, paved: true, label: 'RNIE 2 (Gogounou ⇄ Angaradébou ⇄ Guéné ⇄ Malanville)' },
  // Main East-West Avenue
  { x1: -220, z1: 0, x2: 220, z2: 0, width: 12, paved: true, label: 'Avenue Centrale' },
  // Inner Ring paved/improved streets
  { x1: -75, z1: -145, x2: -75, z2: 145, width: 9, paved: true },
  { x1: 75, z1: -145, x2: 75, z2: 145, width: 9, paved: true },
  { x1: -145, z1: -75, x2: 145, z2: -75, width: 9, paved: true },
  { x1: -145, z1: 75, x2: 145, z2: 75, width: 9, paved: true },
  // Outer laterite village tracks
  { x1: -145, z1: -145, x2: -145, z2: 145, width: 7, paved: false },
  { x1: 145, z1: -145, x2: 145, z2: 145, width: 7, paved: false },
  { x1: -180, z1: -145, x2: 180, z2: -145, width: 7, paved: false },
  { x1: -180, z1: 145, x2: 180, z2: 145, width: 7, paved: false },
  // Village track at Angaradébou
  { x1: -44, z1: 376, x2: 44, z2: 376, width: 7, paved: false },
];

/** Smooth roundabout ring arc keeping central island on driver's left (Benin right-hand traffic) */
function roundaboutArc(startAngle: number, endAngle: number, radius = 11.4, steps = 6): Array<{ x: number; z: number }> {
  const pts: Array<{ x: number; z: number }> = [];
  // In (x, z) with +Y up, going counter-clockwise from above means angle DECREASES
  let delta = endAngle - startAngle;
  while (delta > 0) delta -= Math.PI * 2;
  for (let i = 0; i <= steps; i++) {
    const a = startAngle + (delta * i) / steps;
    pts.push({ x: Math.cos(a) * radius, z: Math.sin(a) * radius });
  }
  return pts;
}

export const TRAFFIC_LOOPS: Array<Array<{ x: number; z: number }>> = [
  // Loop 0: Inner paved ring (never intersects the central island)
  [
    { x: -75, z: -75 },
    { x: 75, z: -75 },
    { x: 75, z: 75 },
    { x: -75, z: 75 },
  ],
  // Loop 1: RNIE 2 North-South — right-hand side of road keeping central island on LEFT
  [
    { x: -3.4, z: -158 },
    { x: -3.4, z: -20 },
    ...roundaboutArc(Math.atan2(-10.8, -3.4), Math.atan2(10.8, -3.4), 11.4, 6),
    { x: -3.4, z: 20 },
    { x: -3.4, z: 158 },
    { x: 3.4, z: 158 },
    { x: 3.4, z: 20 },
    ...roundaboutArc(Math.atan2(10.8, 3.4), Math.atan2(-10.8, 3.4), 11.4, 6),
    { x: 3.4, z: -20 },
    { x: 3.4, z: -158 },
  ],
  // Loop 2: East-West avenue — right-hand side of road keeping central island on LEFT
  [
    { x: -158, z: 2.9 },
    { x: -20, z: 2.9 },
    ...roundaboutArc(Math.atan2(2.9, -10.8), Math.atan2(2.9, 10.8), 11.4, 6),
    { x: 20, z: 2.9 },
    { x: 158, z: 2.9 },
    { x: 158, z: -2.9 },
    { x: 20, z: -2.9 },
    ...roundaboutArc(Math.atan2(-2.9, 10.8), Math.atan2(-2.9, -10.8), 11.4, 6),
    { x: -20, z: -2.9 },
    { x: -158, z: -2.9 },
  ],
  // Loop 3: RNIE 2 North Corridor express (Kandi -> Angaradébou -> Kandi)
  [
    { x: -3.5, z: 145 },
    { x: -3.5, z: 295 },
    { x: -3.5, z: 408 },
    { x: 3.5, z: 408 },
    { x: 3.5, z: 295 },
    { x: 3.5, z: 145 },
  ],
];

// Registry preparing future expansion across Benin's 12 departments & 77 communes
export const BENIN_COMMUNE_REGISTRY: BeninCommuneRef[] = [
  { name: 'Kandi', department: 'Alibori', status: 'playable', directionFromKandi: 'Ville de départ' },
  { name: 'Angaradébou (corridor)', department: 'Alibori', status: 'playable', directionFromKandi: 'Nord (RNIE 2 — ouvert)' },
  { name: 'Guéné (borne RNIE 2)', department: 'Alibori', status: 'playable', directionFromKandi: 'Nord (extension ouverte)' },
  { name: 'Malanville', department: 'Alibori', status: 'planned', directionFromKandi: 'Nord (108 km, RNIE 2)' },
  { name: 'Banikoara', department: 'Alibori', status: 'planned', directionFromKandi: 'Ouest (69 km)' },
  { name: 'Gogounou', department: 'Alibori', status: 'planned', directionFromKandi: 'Sud (37 km, RNIE 2)' },
  { name: 'Ségbana', department: 'Alibori', status: 'planned', directionFromKandi: 'Est (113 km)' },
  { name: 'Karimama', department: 'Alibori', status: 'planned', directionFromKandi: 'Nord-Ouest' },
  { name: 'Nikki', department: 'Borgou', status: 'planned', directionFromKandi: 'Sud-Est' },
  { name: 'Parakou', department: 'Borgou', status: 'planned', directionFromKandi: 'Sud (RNIE 2)' },
  { name: 'Natitingou', department: 'Atacora', status: 'planned', directionFromKandi: 'Sud-Ouest' },
  { name: 'Djougou', department: 'Donga', status: 'planned', directionFromKandi: 'Sud-Ouest' },
  { name: 'Bohicon', department: 'Zou', status: 'planned', directionFromKandi: 'Sud' },
  { name: 'Porto-Novo', department: 'Ouémé', status: 'planned', directionFromKandi: 'Sud-Est' },
  { name: 'Cotonou', department: 'Littoral', status: 'planned', directionFromKandi: 'Sud (RNIE 2)' },
];

export function getDistrictAt(x: number, z: number): DistrictDef {
  let best = KANDI_DISTRICTS[0];
  let bestDist = Infinity;
  for (const d of KANDI_DISTRICTS) {
    const dist = Math.hypot(x - d.x, z - d.z) / Math.max(1, d.radius);
    if (dist < bestDist) {
      bestDist = dist;
      best = d;
    }
  }
  return best;
}

export function isOnRoad(x: number, z: number, margin = 1.5): boolean {
  // Central roundabout
  if (Math.hypot(x, z) < 16 + margin) return true;
  for (const r of KANDI_ROADS) {
    const half = r.width / 2 + margin;
    if (r.x1 === r.x2) {
      if (Math.abs(x - r.x1) <= half && z >= Math.min(r.z1, r.z2) - margin && z <= Math.max(r.z1, r.z2) + margin) {
        return true;
      }
    } else if (r.z1 === r.z2) {
      if (Math.abs(z - r.z1) <= half && x >= Math.min(r.x1, r.x2) - margin && x <= Math.max(r.x1, r.x2) + margin) {
        return true;
      }
    }
  }
  return false;
}

export function groundHeightAt(_x: number, _z: number): number {
  return 0;
}
