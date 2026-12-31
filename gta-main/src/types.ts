export type QualityProfile = 'eco' | 'balanced' | 'quality';
export type WeatherType = 'sunny' | 'cloudy' | 'rain';
export type CameraMode = 'third' | 'far' | 'hood';
export type VehicleType = 'moto' | 'taxi' | 'car' | 'pickup' | 'utility';
export type OutfitId = 'casual' | 'market' | 'driver';
export type InteriorId = 'home' | 'shop_market' | 'garage' | 'maquis' | 'admin' | 'atelier' | null;
export type MenuTab = 'pause' | 'map' | 'missions' | 'inventory' | 'shop' | 'settings' | null;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  kind?: 'building' | 'wall' | 'prop' | 'tree';
}

export interface DistrictDef {
  id: string;
  name: string;
  description: string;
  x: number;
  z: number;
  radius: number;
  color: string;
}

export interface LandmarkDef {
  id: string;
  name: string;
  category: 'market' | 'fuel' | 'school' | 'health' | 'admin' | 'station' | 'home' | 'shop' | 'garage';
  x: number;
  z: number;
  radius: number;
}

export interface DialogueLine {
  speaker: string;
  role: string;
  text: string;
}

export type ObjectiveType =
  | 'reach'
  | 'talk'
  | 'collect'
  | 'enter_vehicle'
  | 'deliver'
  | 'visit_all'
  | 'earn_money'
  | 'drive_distance';

export interface MissionObjective {
  id: string;
  label: string;
  type: ObjectiveType;
  targetX?: number;
  targetZ?: number;
  targetRadius?: number;
  npcId?: string;
  vehicleType?: VehicleType;
  countTarget?: number;
  landmarkIds?: string[];
  dialogue?: DialogueLine[];
}

export interface MissionDef {
  id: string;
  chapter: number;
  number: number;
  title: string;
  summary: string;
  giverNpcId: string;
  rewardMoney: number;
  rewardReputation: number;
  requiredReputation?: number;
  unlocksActivity?: string;
  objectives: MissionObjective[];
  failOnLowHealth?: boolean;
  timeLimitSec?: number;
}

export interface ActiveMissionState {
  missionId: string;
  objectiveIndex: number;
  progress: number;
  visitedLandmarks: string[];
  carryingParcel: boolean;
  passengerOnBoard: boolean;
  elapsedSec: number;
}

export interface ShopItem {
  id: string;
  name: string;
  category: 'food' | 'outfit' | 'vehicle' | 'item' | 'upgrade';
  price: number;
  description: string;
  healAmount?: number;
  outfitId?: OutfitId;
  vehicleType?: VehicleType;
  upgradeKey?: 'engine' | 'suspension';
}

export interface GameSettings {
  quality: QualityProfile;
  volume: number;
  muted: boolean;
  cameraSensitivity: number;
  invertY: boolean;
  touchControls: boolean;
  weatherMode: 'auto' | WeatherType;
}

export interface SaveData {
  version: number;
  savedAt: string;
  playerPos: Vec3;
  playerYaw: number;
  health: number;
  stamina: number;
  money: number;
  reputation: number;
  outfit: OutfitId;
  ownedOutfits: OutfitId[];
  ownedVehicles: VehicleType[];
  inventory: Record<string, number>;
  completedMissionIds: string[];
  activeMission: ActiveMissionState | null;
  timeOfDay: number; // 0..24 hours
  weather: WeatherType;
  dayCount: number;
  unlockedActivities: string[];
  deliveriesCompleted: number;
  discoveredDistricts?: string[];
  districtReputation?: Record<string, number>;
  npcRelations?: Record<string, number>;
  vehicleUpgrades?: string[];
  tradeCargo?: Record<string, number>;
  ridesCompleted?: number;
  settings: GameSettings;
}

export interface InteractionPrompt {
  key: string;
  label: string;
  sublabel?: string;
  kind: 'npc' | 'vehicle' | 'shop' | 'pickup' | 'mission' | 'fuel' | 'landmark' | 'door';
}

export interface MiniMapEntity {
  x: number;
  z: number;
  kind: 'npc' | 'quest' | 'vehicle' | 'traffic' | 'objective' | 'landmark' | 'shop';
  color?: string;
  label?: string;
}

export interface GameSnapshot {
  started: boolean;
  paused: boolean;
  menuTab: MenuTab;
  health: number;
  stamina: number;
  money: number;
  reputation: number;
  timeOfDay: number;
  dayCount: number;
  weather: WeatherType;
  districtName: string;
  discoveredDistricts: string[];
  totalDistricts: number;
  currentInterior: InteriorId;
  interiorName: string | null;
  outfit: OutfitId;
  ownedOutfits: OutfitId[];
  ownedVehicles: VehicleType[];
  inventory: Record<string, number>;
  inVehicle: boolean;
  vehicleName: string;
  vehicleType: VehicleType | null;
  speedKmh: number;
  vehicleHealth: number;
  cameraMode: CameraMode;
  crouching: boolean;
  prompt: InteractionPrompt | null;
  dialogue: {
    speaker: string;
    role: string;
    text: string;
    lineIndex: number;
    totalLines: number;
  } | null;
  activeMission: {
    def: MissionDef;
    objective: MissionObjective;
    progress: number;
    targetCount: number;
    distanceM: number | null;
    timeLeftSec: number | null;
  } | null;
  completedMissionIds: string[];
  availableMissions: MissionDef[];
  unlockedActivities: string[];
  deliveriesCompleted: number;
  deliveryActive: boolean;
  notifications: Array<{ id: number; text: string; tone: 'info' | 'reward' | 'warning' }>;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  mapEntities: MiniMapEntity[];
  settings: GameSettings;
  hasSave: boolean;
  chapterComplete: boolean;
  chapter2Complete: boolean;
  chapter3Complete: boolean;
  chapter4Complete: boolean;
  ridesCompleted: number;
  rideActive: boolean;
  rideLabel: string | null;
  tradeCargo: Record<string, number>;
  districtReputation: Record<string, number>;
  npcRelations: Record<string, number>;
  vehicleUpgrades: string[];
  perfStats: {
    fps: number;
    frameMs: number;
    drawCalls: number;
    memoryMb: number | null;
    loadTimeMs: number;
  };
  missionBanner: { title: string; subtitle: string; reward?: string; tone: 'start' | 'complete' | 'fail' } | null;
}

export interface BeninCommuneRef {
  name: string;
  department: string;
  status: 'playable' | 'planned';
  directionFromKandi: string;
}
