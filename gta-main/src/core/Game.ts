import * as THREE from 'three';
import type {
  GameSettings,
  GameSnapshot,
  InteractionPrompt,
  InteriorId,
  MenuTab,
  MiniMapEntity,
  OutfitId,
  QualityProfile,
  SaveData,
  VehicleType,
  WeatherType,
} from '../types';
import { SceneManager } from './SceneManager';
import { AssetManager } from './AssetManager';
import { GameLoop } from './GameLoop';
import { KandiWorld } from '../world/KandiWorld';
import { getDistrictAt, KANDI_DISTRICTS, KANDI_LANDMARKS } from '../world/KandiData';
import { Player } from '../player/Player';
import { PlayerAnimator } from '../player/PlayerAnimations';
import { PlayerController, type InputState } from '../player/PlayerController';
import { CameraController } from '../player/CameraController';
import { Vehicle } from '../vehicles/Vehicle';
import { VehicleController } from '../vehicles/VehicleController';
import { TrafficSystem } from '../vehicles/TrafficSystem';
import { DustSystem } from '../vehicles/DustSystem';
import { NPCManager } from '../ai/NPCManager';
import { DialogueSystem } from '../ai/DialogueSystem';
import { MissionManager } from '../missions/MissionManager';
import { MissionTriggers } from '../missions/MissionTriggers';
import { FREE_DELIVERY_ROUTES, PASSENGER_RIDE_ROUTES, TRADE_GOODS } from '../missions/MissionData';
import { SaveSystem, DEFAULT_SETTINGS } from '../systems/SaveSystem';
import { Economy, formatFCFA, SHOP_CATALOG } from '../systems/Economy';
import { Inventory } from '../systems/Inventory';
import { AudioManager } from '../systems/AudioManager';
import { findNearestInteractiveLandmark, findNearestVehicle, formatNpcPrompt } from '../systems/InteractionSystem';

export interface TouchInput {
  moveX: number;
  moveY: number;
  sprint: boolean;
  jump: boolean;
}

export class Game {
  private readonly sceneMgr: SceneManager;
  private readonly assets: AssetManager;
  private readonly world: KandiWorld;
  private readonly player: Player;
  private readonly animator: PlayerAnimator;
  private readonly playerCtrl: PlayerController;
  private readonly camCtrl: CameraController;
  private readonly vehicles: Vehicle[] = [];
  private readonly vehicleCtrl: VehicleController;
  private readonly traffic: TrafficSystem;
  private readonly dust: DustSystem;
  private readonly npcMgr: NPCManager;
  private currentInterior: InteriorId = null;
  private discoveredDistricts = new Set<string>(['quartier_depart']);
  private districtReputation: Record<string, number> = { quartier_depart: 5 };
  private npcRelations: Record<string, number> = { moussa: 15 };
  private vehicleUpgrades = new Set<string>();
  private readonly loadTimeMs: number;
  private readonly dialogue: DialogueSystem;
  private readonly missionMgr: MissionManager;
  private readonly triggers: MissionTriggers;
  private readonly saveSys: SaveSystem;
  private readonly economy: Economy;
  private readonly inventory: Inventory;
  private readonly audio: AudioManager;
  private readonly loop: GameLoop;
  private readonly onSnapshot: (snap: GameSnapshot) => void;

  private settings: GameSettings = { ...DEFAULT_SETTINGS };
  private started = false;
  private paused = false;
  private menuTab: MenuTab = null;
  private currentPrompt: InteractionPrompt | null = null;
  private promptAction: (() => void) | null = null;
  private notifications: Array<{ id: number; text: string; tone: 'info' | 'reward' | 'warning'; ttl: number }> = [];
  private notifId = 1;
  private missionBanner: {
    title: string;
    subtitle: string;
    reward?: string;
    tone: 'start' | 'complete' | 'fail';
    ttl: number;
  } | null = null;

  private freeDelivery: {
    routeIdx: number;
    stage: 'pickup' | 'deliver';
  } | null = null;
  private activeRide: {
    routeIdx: number;
  } | null = null;
  private ridesCompleted = 0;
  private tradeCargo: Record<string, number> = {};

  private keys = new Set<string>();
  private jumpQueued = false;
  private crouchQueued = false;
  private hornQueued = false;
  private touch: TouchInput = { moveX: 0, moveY: 0, sprint: false, jump: false };
  private snapshotTimer = 0;
  private autosaveTimer = 45;
  private keyDownBound: (e: KeyboardEvent) => void;
  private keyUpBound: (e: KeyboardEvent) => void;
  private hornCooldown = 0;

  constructor(container: HTMLElement, onSnapshot: (snap: GameSnapshot) => void) {
    const bootStart = performance.now();
    this.onSnapshot = onSnapshot;
    this.saveSys = new SaveSystem();
    const existing = this.saveSys.load();
    if (existing?.settings) {
      this.settings = { ...DEFAULT_SETTINGS, ...existing.settings };
    }

    this.sceneMgr = new SceneManager(container, this.settings.quality);
    this.assets = new AssetManager();
    this.assets.init(this.sceneMgr.renderer);

    this.world = new KandiWorld(this.sceneMgr.scene, this.assets, this.sceneMgr.isSoftwareGl);
    this.world.weather.setMode(this.settings.weatherMode);

    this.player = new Player(this.assets);
    this.sceneMgr.scene.add(this.player.mesh);

    this.animator = new PlayerAnimator();
    this.playerCtrl = new PlayerController();
    this.camCtrl = new CameraController(this.sceneMgr.renderer.domElement);
    this.camCtrl.sensitivity = this.settings.cameraSensitivity;
    this.camCtrl.invertY = this.settings.invertY;

    this.vehicleCtrl = new VehicleController();
    this.spawnParkedVehicles();

    this.traffic = new TrafficSystem(this.sceneMgr.scene, this.assets);
    this.dust = new DustSystem(this.sceneMgr.scene, this.assets);
    this.npcMgr = new NPCManager(this.sceneMgr.scene, this.assets);
    this.dialogue = new DialogueSystem();
    this.missionMgr = new MissionManager();
    this.triggers = new MissionTriggers(this.sceneMgr.scene);
    this.economy = new Economy();
    this.inventory = new Inventory();
    this.audio = new AudioManager();
    this.audio.setVolume(this.settings.volume, this.settings.muted);

    // Prepare first view
    this.world.update(0.016, 0, 0, this.getActiveRadius(), true);
    this.camCtrl.update(this.sceneMgr.camera, this.player.pos, this.player.yaw, false, 0, 1, true);
    this.sceneMgr.precompile();

    this.keyDownBound = (e) => this.handleKeyDown(e);
    this.keyUpBound = (e) => this.handleKeyUp(e);
    window.addEventListener('keydown', this.keyDownBound);
    window.addEventListener('keyup', this.keyUpBound);

    this.loop = new GameLoop(this.sceneMgr.renderer, this.sceneMgr.isSoftwareGl, (dt) => this.tick(dt));
    this.loop.start();
    this.loadTimeMs = Math.round(performance.now() - bootStart);
    this.emitSnapshot();
  }

  private spawnParkedVehicles(): void {
    const spawns: Array<{ id: string; type: VehicleType; x: number; z: number; yaw: number; color: number; owned?: boolean }> = [
      // Starter Moto parked right outside the family home
      { id: 'parked_moto_home', type: 'moto', x: -24, z: -28, yaw: Math.PI * 0.5, color: 0xe5a93b, owned: true },
      // Spare Moto near the fuel station
      { id: 'parked_moto_station', type: 'moto', x: -26, z: 36, yaw: Math.PI * 0.2, color: 0xb83f2e },
      // Taxi near central roundabout
      { id: 'parked_taxi_centre', type: 'taxi', x: -12, z: -20, yaw: 0, color: 0xf2c12e },
      // Personal car at Garage Alibori
      { id: 'parked_car_garage', type: 'car', x: -94, z: -32, yaw: Math.PI * 0.5, color: 0x26547c },
      // Pickup at Grand Marché
      { id: 'parked_pickup_market', type: 'pickup', x: 18, z: -38, yaw: 0, color: 0x8f3a2e },
      // Utility van at Zone Administrative
      { id: 'parked_utility_admin', type: 'utility', x: 24, z: 44, yaw: Math.PI * 0.5, color: 0xe6e3d8 },
    ];
    for (const s of spawns) {
      const v = new Vehicle(s.id, s.type, this.assets, s.color);
      v.pos.set(s.x, 0, s.z);
      v.yaw = s.yaw;
      v.isPlayerOwned = Boolean(s.owned);
      v.mesh.position.copy(v.pos);
      v.mesh.rotation.y = v.yaw;
      this.sceneMgr.scene.add(v.mesh);
      this.vehicles.push(v);
    }
  }

  private getActiveRadius(): number {
    return this.settings.quality === 'eco' ? 110 : this.settings.quality === 'balanced' ? 175 : 240;
  }

  private getMaxActiveNPCs(): number {
    return this.settings.quality === 'eco' ? 5 : this.settings.quality === 'balanced' ? 10 : 14;
  }

  private getMaxTraffic(): number {
    return this.settings.quality === 'eco' ? 3 : this.settings.quality === 'balanced' ? 6 : 8;
  }

  public startNewGame(): void {
    this.audio.unlock();
    this.audio.playChime('ui');
    this.started = true;
    this.paused = false;
    this.menuTab = null;
    this.economy.money = 8000;
    this.economy.reputation = 0;
    this.inventory.restore({ eau: 2, bissap: 1 }, ['casual'], ['moto']);
    this.player.health = 100;
    this.player.stamina = 100;
    this.player.setOutfit('casual');
    this.player.setCarryingParcel(false);
    this.player.pos.set(-24, 0, -24);
    this.player.yaw = Math.PI * 0.75;
    if (this.vehicleCtrl.activeVehicle) {
      this.vehicleCtrl.exit(this.player, this.world);
    }
    this.player.syncTransform();
    this.camCtrl.yaw = Math.PI * 0.25;
    this.camCtrl.pitch = 0.28;
    this.world.dayNight.timeOfDay = 9.0;
    this.world.dayNight.dayCount = 1;
    this.freeDelivery = null;
    this.activeRide = null;
    this.ridesCompleted = 0;
    this.tradeCargo = {};
    this.currentInterior = null;
    this.discoveredDistricts = new Set(['quartier_depart']);
    this.districtReputation = { quartier_depart: 5 };
    this.npcRelations = { moussa: 15 };
    this.vehicleUpgrades = new Set();

    this.missionMgr.restore([], null, []);
    const m1 = this.missionMgr.startMission('m1_retour');
    if (m1) {
      this.showBanner(`Mission ${m1.number} : ${m1.title}`, m1.summary, undefined, 'start');
    }
    this.notify('Bienvenue à Kandi. Parlez à Oncle Moussa (E) pour commencer.', 'info');
    this.syncMissionVisuals();
    this.emitSnapshot();
  }

  public continueGame(): void {
    this.audio.unlock();
    const data = this.saveSys.load();
    if (!data) {
      this.startNewGame();
      return;
    }
    this.audio.playChime('ui');
    this.started = true;
    this.paused = false;
    this.menuTab = null;
    this.currentInterior = null;

    this.player.pos.set(data.playerPos.x, data.playerPos.y || 0, data.playerPos.z);
    this.player.yaw = data.playerYaw || 0;
    this.player.health = data.health ?? 100;
    this.player.stamina = data.stamina ?? 100;
    this.player.setOutfit(data.outfit || 'casual');
    this.player.syncTransform();

    this.economy.money = data.money ?? 8000;
    this.economy.reputation = data.reputation ?? 0;
    this.discoveredDistricts = new Set(data.discoveredDistricts?.length ? data.discoveredDistricts : ['quartier_depart']);
    this.districtReputation = { ...(data.districtReputation || { quartier_depart: 5 }) };
    this.npcRelations = { ...(data.npcRelations || { moussa: 15 }) };
    this.vehicleUpgrades = new Set(data.vehicleUpgrades || []);
    this.tradeCargo = { ...(data.tradeCargo || {}) };
    this.ridesCompleted = data.ridesCompleted ?? 0;
    this.deliveriesCompleted = data.deliveriesCompleted ?? 0;
    this.activeRide = null;
    this.inventory.restore(data.inventory, data.ownedOutfits, data.ownedVehicles);
    this.missionMgr.restore(data.completedMissionIds || [], data.activeMission || null, data.unlockedActivities || []);
    this.player.setCarryingParcel(Boolean(data.activeMission?.carryingParcel));

    this.world.dayNight.timeOfDay = data.timeOfDay ?? 9.0;
    this.world.dayNight.dayCount = data.dayCount ?? 1;
    this.world.weather.setWeather(data.weather || 'sunny');
    this.applySettings(data.settings);

    if (!this.missionMgr.active) {
      const next = this.missionMgr.getNextMission(this.economy.reputation);
      if (next) {
        this.missionMgr.startMission(next.id);
      }
    }

    this.notify('Partie chargée — bon retour à Kandi !', 'info');
    this.syncMissionVisuals();
    this.emitSnapshot();
  }

  public saveGame(silent = false): boolean {
    const data: SaveData = {
      version: 1,
      savedAt: new Date().toISOString(),
      playerPos: { x: this.player.pos.x, y: this.player.pos.y, z: this.player.pos.z },
      playerYaw: this.player.yaw,
      health: this.player.health,
      stamina: this.player.stamina,
      money: this.economy.money,
      reputation: this.economy.reputation,
      outfit: this.player.outfit,
      ownedOutfits: Array.from(this.inventory.ownedOutfits),
      ownedVehicles: Array.from(this.inventory.ownedVehicles),
      inventory: this.inventory.getSnapshot(),
      completedMissionIds: Array.from(this.missionMgr.completedIds),
      activeMission: this.missionMgr.active ? { ...this.missionMgr.active.state } : null,
      timeOfDay: this.world.dayNight.timeOfDay,
      weather: this.world.weather.current,
      dayCount: this.world.dayNight.dayCount,
      unlockedActivities: Array.from(this.missionMgr.unlockedActivities),
      deliveriesCompleted: this.deliveriesCompleted,
      discoveredDistricts: Array.from(this.discoveredDistricts),
      districtReputation: { ...this.districtReputation },
      npcRelations: { ...this.npcRelations },
      vehicleUpgrades: Array.from(this.vehicleUpgrades),
      tradeCargo: { ...this.tradeCargo },
      ridesCompleted: this.ridesCompleted,
      settings: { ...this.settings },
    };
    const ok = this.saveSys.save(data);
    if (!silent) {
      this.audio.playChime('ui');
      this.notify(ok ? 'Progression sauvegardée.' : 'Échec de la sauvegarde.', ok ? 'info' : 'warning');
      this.emitSnapshot();
    }
    return ok;
  }

  private deliveriesCompleted = 0;

  public setMenuTab(tab: MenuTab): void {
    this.audio.unlock();
    this.audio.playChime('ui');
    this.menuTab = tab;
    this.paused = tab !== null;
    this.emitSnapshot();
  }

  public togglePause(): void {
    if (!this.started) return;
    if (this.dialogue.isActive()) {
      this.dialogue.cancel();
      this.emitSnapshot();
      return;
    }
    if (this.menuTab !== null) {
      this.setMenuTab(null);
    } else {
      this.setMenuTab('pause');
    }
  }

  public returnToTitle(): void {
    this.saveGame(true);
    this.started = false;
    this.paused = false;
    this.menuTab = null;
    this.dialogue.cancel();
    this.emitSnapshot();
  }

  public applySettings(partial: Partial<GameSettings>): void {
    this.settings = { ...this.settings, ...partial };
    this.sceneMgr.applyQuality(this.settings.quality);
    this.world.dayNight.setShadowEnabled(this.settings.quality !== 'eco' && !this.sceneMgr.isSoftwareGl);
    this.audio.setVolume(this.settings.volume, this.settings.muted);
    this.camCtrl.sensitivity = this.settings.cameraSensitivity;
    this.camCtrl.invertY = this.settings.invertY;
    this.world.weather.setMode(this.settings.weatherMode);
    this.emitSnapshot();
  }

  public setTimePreset(hour: number): void {
    this.world.dayNight.timeOfDay = hour;
    this.emitSnapshot();
  }

  public setWeatherPreset(w: WeatherType): void {
    this.settings.weatherMode = w;
    this.world.weather.setMode(w);
    this.world.weather.setWeather(w);
    this.emitSnapshot();
  }

  public selectMission(id: string): void {
    const def = this.missionMgr.startMission(id);
    if (!def) return;
    this.freeDelivery = null;
    this.player.setCarryingParcel(false);
    this.showBanner(`Mission ${def.number} : ${def.title}`, def.summary, undefined, 'start');
    this.audio.playChime('ui');
    this.setMenuTab(null);
    this.syncMissionVisuals();
    this.emitSnapshot();
  }

  public startFreeDelivery(): void {
    const routeIdx = Math.floor(Math.random() * FREE_DELIVERY_ROUTES.length);
    this.freeDelivery = { routeIdx, stage: 'pickup' };
    this.activeRide = null;
    const r = FREE_DELIVERY_ROUTES[routeIdx];
    this.notify(`Livraison express : récupère le colis (${r.fromName}).`, 'info');
    this.audio.playChime('ui');
    this.setMenuTab(null);
    this.syncMissionVisuals();
    this.emitSnapshot();
  }

  public startPassengerRide(): void {
    const routeIdx = Math.floor(Math.random() * PASSENGER_RIDE_ROUTES.length);
    this.activeRide = { routeIdx };
    this.freeDelivery = null;
    const r = PASSENGER_RIDE_ROUTES[routeIdx];
    this.notify(`Course passager : dépose ${r.passenger} à ${r.toName} (+${formatFCFA(r.reward)}).`, 'info');
    this.audio.playChime('ui');
    this.setMenuTab(null);
    this.syncMissionVisuals();
    this.emitSnapshot();
  }

  public buyTradeGood(goodId: string): void {
    const good = TRADE_GOODS.find((g) => g.id === goodId);
    if (!good) return;
    if (!this.economy.canAfford(good.buyPrice)) {
      this.notify('Fonds insuffisants pour acheter ce lot.', 'warning');
      this.emitSnapshot();
      return;
    }
    this.economy.spend(good.buyPrice);
    this.tradeCargo[good.id] = (this.tradeCargo[good.id] ?? 0) + 1;
    this.audio.playChime('pickup');
    this.notify(`Lot acheté : ${good.name} (${this.tradeCargo[good.id]} en stock).`, 'info');
    this.saveGame(true);
    this.emitSnapshot();
  }

  public sellTradeGood(goodId: string): void {
    const good = TRADE_GOODS.find((g) => g.id === goodId);
    if (!good) return;
    const qty = this.tradeCargo[good.id] ?? 0;
    if (qty <= 0) {
      this.notify('Aucun lot en stock à revendre.', 'warning');
      return;
    }
    this.tradeCargo[good.id] = qty - 1;
    if (this.tradeCargo[good.id] <= 0) delete this.tradeCargo[good.id];
    this.economy.earn(good.sellPrice);
    this.economy.addReputation(4);
    this.audio.playChime('complete');
    this.notify(`Vendu : ${good.name} (+${formatFCFA(good.sellPrice)} · +4 rép.)`, 'reward');
    this.saveGame(true);
    this.emitSnapshot();
  }

  public buyShopItem(itemId: string): void {
    const item = SHOP_CATALOG.find((i) => i.id === itemId);
    if (!item) return;
    if (!this.economy.canAfford(item.price)) {
      this.notify('Fonds insuffisants.', 'warning');
      this.emitSnapshot();
      return;
    }

    if (item.category === 'outfit' && item.outfitId) {
      if (this.inventory.ownedOutfits.has(item.outfitId)) {
        this.player.setOutfit(item.outfitId);
        this.notify(`Tenue équipée : ${item.name}.`, 'info');
        this.emitSnapshot();
        return;
      }
      this.economy.spend(item.price);
      this.inventory.ownedOutfits.add(item.outfitId);
      this.player.setOutfit(item.outfitId);
      this.notify(`Acheté et équipé : ${item.name}.`, 'reward');
    } else if (item.category === 'vehicle' && item.vehicleType) {
      if (this.inventory.ownedVehicles.has(item.vehicleType)) {
        this.spawnOwnedVehicleNearPlayer(item.vehicleType);
        this.notify(`${item.name} livré près de vous.`, 'info');
        this.setMenuTab(null);
        return;
      }
      this.economy.spend(item.price);
      this.inventory.ownedVehicles.add(item.vehicleType);
      this.spawnOwnedVehicleNearPlayer(item.vehicleType);
      this.notify(`Véhicule acheté : ${item.name} !`, 'reward');
    } else if (item.category === 'upgrade' && item.upgradeKey) {
      if (this.vehicleUpgrades.has(item.upgradeKey)) {
        this.notify('Amélioration déjà installée sur vos véhicules.', 'info');
        this.emitSnapshot();
        return;
      }
      this.economy.spend(item.price);
      this.vehicleUpgrades.add(item.upgradeKey);
      this.notify(`Amélioration installée : ${item.name} !`, 'reward');
    } else {
      this.economy.spend(item.price);
      this.inventory.addItem(item.id, 1);
      this.notify(`Acheté : ${item.name}.`, 'info');
    }

    this.audio.playChime('pickup');
    this.saveGame(true);
    this.emitSnapshot();
  }

  public equipOutfit(outfit: OutfitId): void {
    if (!this.inventory.ownedOutfits.has(outfit)) return;
    this.player.setOutfit(outfit);
    this.audio.playChime('ui');
    this.emitSnapshot();
  }

  public useInventoryItem(itemId: string): void {
    const item = SHOP_CATALOG.find((i) => i.id === itemId);
    if (!item) return;
    if (!this.inventory.consumeItem(itemId)) return;
    if (item.healAmount) {
      this.player.health = Math.min(100, this.player.health + item.healAmount);
      this.player.stamina = Math.min(100, this.player.stamina + 35);
      this.notify(`Consommé : ${item.name} (+${item.healAmount} santé).`, 'info');
    }
    this.audio.playChime('pickup');
    this.emitSnapshot();
  }

  public spawnOwnedVehicleNearPlayer(type: VehicleType): void {
    if (!this.inventory.ownedVehicles.has(type)) return;
    const x = this.player.pos.x + Math.sin(this.player.yaw + Math.PI * 0.5) * 3.8;
    const z = this.player.pos.z + Math.cos(this.player.yaw + Math.PI * 0.5) * 3.8;
    const resolved = this.world.resolveCircleCollision(x, z, 2.2);

    // Move existing owned vehicle of that type if already spawned
    const existing = this.vehicles.find((v) => v.spec.type === type && v.isPlayerOwned && v !== this.vehicleCtrl.activeVehicle);
    if (existing) {
      existing.pos.set(resolved.x, 0, resolved.z);
      existing.yaw = this.player.yaw;
      existing.repair();
      existing.syncTransform(0.016);
      existing.mesh.visible = true;
    } else {
      const v = new Vehicle(`owned_${type}_${Date.now()}`, type, this.assets);
      v.isPlayerOwned = true;
      v.pos.set(resolved.x, 0, resolved.z);
      v.yaw = this.player.yaw;
      v.syncTransform(0.016);
      this.sceneMgr.scene.add(v.mesh);
      this.vehicles.push(v);
    }
    this.notify('Véhicule appelé à proximité.', 'info');
    this.emitSnapshot();
  }

  public repairActiveVehicle(): void {
    const v = this.vehicleCtrl.activeVehicle;
    if (!v) return;
    if (this.economy.spend(1500)) {
      v.repair();
      this.notify('Véhicule réparé (-1 500 FCFA).', 'info');
      this.audio.playChime('pickup');
    } else {
      this.notify('1 500 FCFA requis pour réparer.', 'warning');
    }
    this.emitSnapshot();
  }

  public triggerInteract(): void {
    this.audio.unlock();
    if (!this.started || this.paused) return;
    if (this.dialogue.isActive()) {
      this.dialogue.advance();
      this.audio.playChime('ui');
      this.emitSnapshot();
      return;
    }
    if (this.promptAction) {
      this.player.interactingTimer = 0.5;
      this.promptAction();
      this.emitSnapshot();
    }
  }

  public triggerEnterExitVehicle(): void {
    this.audio.unlock();
    if (!this.started || this.paused || this.dialogue.isActive()) return;
    if (this.vehicleCtrl.activeVehicle) {
      this.vehicleCtrl.exit(this.player, this.world);
      this.audio.playChime('ui');
      this.emitSnapshot();
      return;
    }
    const allVehicles = [...this.vehicles, ...this.traffic.vehicles];
    const nearest = findNearestVehicle(allVehicles, this.player.pos.x, this.player.pos.z, 4.6);
    if (nearest) {
      this.vehicleCtrl.enter(nearest, this.player);
      this.audio.playChime('ui');
      this.notify(`Conduite : ${nearest.spec.name}`, 'info');
      // Check mission objective for entering vehicle
      if (this.missionMgr.active) {
        const obj = this.missionMgr.active.currentObjective;
        if (obj.type === 'enter_vehicle' && (!obj.vehicleType || obj.vehicleType === nearest.spec.type)) {
          this.completeCurrentObjective();
        }
      }
      this.emitSnapshot();
    }
  }

  public triggerHorn(): void {
    if (!this.vehicleCtrl.activeVehicle || this.hornCooldown > 0) return;
    this.hornCooldown = 0.5;
    this.audio.playHorn(this.vehicleCtrl.activeVehicle.spec.type === 'moto');
    this.npcMgr.triggerHornAlert(this.player.pos.x, this.player.pos.z);
  }

  public cycleCamera(): void {
    const mode = this.camCtrl.cycleMode();
    this.notify(
      mode === 'third' ? 'Caméra : 3e personne' : mode === 'far' ? 'Caméra : Large' : 'Caméra : Capot',
      'info'
    );
    this.emitSnapshot();
  }

  public setTouchInput(partial: Partial<TouchInput>): void {
    this.touch = { ...this.touch, ...partial };
  }

  public advanceDialogue(): void {
    if (!this.dialogue.isActive()) return;
    this.dialogue.advance();
    this.audio.playChime('ui');
    this.emitSnapshot();
  }

  private handleKeyDown(e: KeyboardEvent): void {
    this.audio.unlock();
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    if (e.repeat) return;

    if (code === 'Escape') {
      this.togglePause();
      return;
    }
    if (!this.started) {
      if (code === 'Enter' || code === 'Space') {
        this.startNewGame();
      }
      return;
    }

    if (code === 'KeyM') {
      this.setMenuTab(this.menuTab === 'map' ? null : 'map');
      return;
    }
    if (code === 'Tab') {
      this.setMenuTab(this.menuTab === 'missions' ? null : 'missions');
      return;
    }
    if (code === 'KeyI') {
      this.setMenuTab(this.menuTab === 'inventory' ? null : 'inventory');
      return;
    }
    if (code === 'KeyE' || (this.dialogue.isActive() && (code === 'Space' || code === 'Enter'))) {
      this.triggerInteract();
      return;
    }
    if (this.paused || this.dialogue.isActive()) return;

    if (code === 'KeyF') {
      this.triggerEnterExitVehicle();
      return;
    }
    if (code === 'KeyC') {
      this.cycleCamera();
      return;
    }
    if (code === 'KeyX' || code === 'ControlLeft') {
      this.crouchQueued = true;
      return;
    }
    if (code === 'KeyH') {
      this.hornQueued = true;
      return;
    }
    if (code === 'Space') {
      this.jumpQueued = true;
    }
    this.keys.add(code);
    this.keys.add(e.key.toLowerCase());
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
    this.keys.delete(e.key.toLowerCase());
  }

  private buildInputState(): InputState {
    // Support BOTH AZERTY (ZQSD) and QWERTY (WASD) + Arrow keys + Touch
    const fwd =
      (this.keys.has('z') || this.keys.has('w') || this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('s') || this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const rgt =
      (this.keys.has('d') || this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('q') || this.keys.has('a') || this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);

    const input: InputState = {
      forward: Math.max(-1, Math.min(1, fwd + this.touch.moveY)),
      right: Math.max(-1, Math.min(1, rgt + this.touch.moveX)),
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touch.sprint,
      jumpPressed: this.jumpQueued || this.touch.jump,
      crouchToggle: this.crouchQueued,
      horn: this.hornQueued,
    };
    this.jumpQueued = false;
    this.crouchQueued = false;
    this.hornQueued = false;
    this.touch.jump = false;
    return input;
  }

  private tick(dt: number): void {
    if (this.hornCooldown > 0) this.hornCooldown -= dt;

    // Update timers for notifications & mission banner
    if (this.notifications.length) {
      this.notifications = this.notifications.filter((n) => {
        n.ttl -= dt;
        return n.ttl > 0;
      });
    }
    if (this.missionBanner) {
      this.missionBanner.ttl -= dt;
      if (this.missionBanner.ttl <= 0) this.missionBanner = null;
    }

    const focusX = this.player.pos.x;
    const focusZ = this.player.pos.z;

    if (!this.started) {
      this.world.update(dt, 0, 0, this.getActiveRadius(), false);
      this.npcMgr.update(dt, 0, 0, this.getMaxActiveNPCs(), this.traffic.vehicles);
      this.traffic.update(dt, 0, 0, null, this.world.dayNight.isNight(), this.getMaxTraffic(), this.npcMgr.npcs);
      this.camCtrl.update(this.sceneMgr.camera, this.player.pos, this.player.yaw, false, 0, dt, true);
      this.sceneMgr.render();
      return;
    }

    const frozen = this.paused || this.dialogue.isActive();
    const input = frozen ? { forward: 0, right: 0, sprint: false, jumpPressed: false, crouchToggle: false, horn: false } : this.buildInputState();
    const allVehicles = [...this.vehicles, ...this.traffic.vehicles];

    if (!frozen) {
      if (input.horn) this.triggerHorn();

      if (this.vehicleCtrl.activeVehicle) {
        const res = this.vehicleCtrl.update(
          this.player,
          this.world,
          input,
          dt,
          this.world.dayNight.isNight(),
          (impact) => {
            this.audio.playImpact();
            if (impact > 9) {
              this.player.health = Math.max(10, this.player.health - Math.round(impact * 0.45));
            }
          },
          Array.from(this.vehicleUpgrades),
          allVehicles
        );
        if (res.kickingDust) {
          const av = this.vehicleCtrl.activeVehicle;
          const backX = av.pos.x - Math.sin(av.yaw) * (av.spec.length * 0.45);
          const backZ = av.pos.z - Math.cos(av.yaw) * (av.spec.length * 0.45);
          this.dust.emit(backX, 0.35, backZ, res.darkSmoke);
        }
        if (res.distMoved > 0 && this.missionMgr.active?.currentObjective.type === 'drive_distance') {
          this.missionMgr.active.state.progress += res.distMoved;
          if (this.missionMgr.active.state.progress >= (this.missionMgr.active.currentObjective.countTarget ?? 400)) {
            this.completeCurrentObjective();
          }
        }
      } else {
        const interiorClamp = this.currentInterior
          ? (nx: number, nz: number) => this.world.interiors.clampPlayer(this.currentInterior!, nx, nz)
          : undefined;
        this.playerCtrl.update(
          this.player,
          this.world,
          input,
          this.camCtrl.yaw,
          dt,
          (sprinting) => this.audio.playFootstep(sprinting),
          interiorClamp
        );
        this.animator.update(this.player.rig, dt, {
          speed: this.player.speed,
          grounded: this.player.grounded,
          crouching: this.player.crouching,
          sprinting: this.player.sprinting,
          interacting: this.player.interactingTimer > 0,
          carrying: Boolean(this.missionMgr.active?.state.carryingParcel || this.freeDelivery?.stage === 'deliver'),
          inVehicle: false,
        });
      }

      if (!this.currentInterior) {
        const distObj = getDistrictAt(this.player.pos.x, this.player.pos.z);
        if (!this.discoveredDistricts.has(distObj.id)) {
          this.discoveredDistricts.add(distObj.id);
          this.economy.addReputation(3);
          this.districtReputation[distObj.id] = (this.districtReputation[distObj.id] ?? 0) + 5;
          this.notify(`Quartier découvert : ${distObj.name} (+3 rép.)`, 'info');
        }
        this.updateMissionLogic(dt);
        this.updateFreeDeliveryLogic();
        this.updatePassengerRideLogic();
      }

      this.updateInteractionPrompt();

      this.autosaveTimer -= dt;
      if (this.autosaveTimer <= 0) {
        this.autosaveTimer = 50;
        this.saveGame(true);
      }
    }

    const isIndoors = Boolean(this.currentInterior);
    this.dust.update(dt);
    this.world.update(dt, focusX, focusZ, this.getActiveRadius(), this.paused, isIndoors);
    this.triggers.update(dt);
    this.npcMgr.update(dt, focusX, focusZ, this.getMaxActiveNPCs(), allVehicles);
    this.traffic.update(
      dt,
      focusX,
      focusZ,
      this.vehicleCtrl.activeVehicle,
      this.world.dayNight.isNight(),
      this.getMaxTraffic(),
      this.npcMgr.npcs
    );

    // Update parked vehicle lights at night
    const night = this.world.dayNight.isNight();
    for (const v of this.vehicles) {
      if (v !== this.vehicleCtrl.activeVehicle) {
        v.setLights(night ? 0.45 : 0, false);
      }
    }

    const activeV = this.vehicleCtrl.activeVehicle;
    const interiorBounds = this.currentInterior
      ? this.world.interiors.defs[this.currentInterior].bounds
      : undefined;
    this.camCtrl.update(
      this.sceneMgr.camera,
      this.player.pos,
      this.player.yaw,
      Boolean(activeV),
      activeV ? activeV.speed : 0,
      dt,
      false,
      interiorBounds
    );

    const distMarket = Math.min(
      Math.hypot(this.player.pos.x - 38, this.player.pos.z + 38),
      Math.hypot(this.player.pos.x - 16, this.player.pos.z - 376)
    );
    const marketProx = Math.max(0, 1 - distMarket / 65);

    this.audio.updateContinuous(
      dt,
      Boolean(activeV),
      activeV ? activeV.speed : 0,
      activeV?.spec.type === 'moto',
      !isIndoors && this.world.weather.current === 'rain',
      this.paused,
      marketProx,
      night,
      isIndoors,
      this.vehicleUpgrades.has('engine')
    );

    this.sceneMgr.render();

    this.snapshotTimer += dt;
    if (this.snapshotTimer >= 0.12) {
      this.snapshotTimer = 0;
      this.emitSnapshot();
    }
  }

  private updateMissionLogic(dt: number): void {
    const active = this.missionMgr.active;
    if (!active) return;

    active.state.elapsedSec += dt;
    if (active.def.timeLimitSec && active.state.elapsedSec > active.def.timeLimitSec) {
      const failed = this.missionMgr.failActive();
      if (failed) {
        this.audio.playChime('fail');
        this.showBanner(`Mission échouée : ${failed.title}`, 'Temps écoulé. Relance-la depuis le journal (Tab).', undefined, 'fail');
        this.player.setCarryingParcel(false);
        this.syncMissionVisuals();
      }
      return;
    }

    const obj = active.currentObjective;
    const px = this.player.pos.x;
    const pz = this.player.pos.z;

    if (obj.type === 'reach' && typeof obj.targetX === 'number' && typeof obj.targetZ === 'number') {
      if (Math.hypot(px - obj.targetX, pz - obj.targetZ) <= (obj.targetRadius ?? 7)) {
        if (obj.dialogue?.length) {
          this.dialogue.start(obj.dialogue, () => this.completeCurrentObjective());
        } else {
          this.completeCurrentObjective();
        }
      }
    } else if (obj.type === 'collect' && typeof obj.targetX === 'number' && typeof obj.targetZ === 'number') {
      if (Math.hypot(px - obj.targetX, pz - obj.targetZ) <= (obj.targetRadius ?? 5.5)) {
        active.state.carryingParcel = true;
        this.player.setCarryingParcel(true);
        this.audio.playChime('pickup');
        this.notify('Colis récupéré !', 'reward');
        this.completeCurrentObjective();
      }
    } else if (obj.type === 'deliver' && typeof obj.targetX === 'number' && typeof obj.targetZ === 'number') {
      if (Math.hypot(px - obj.targetX, pz - obj.targetZ) <= (obj.targetRadius ?? 7.5)) {
        active.state.carryingParcel = false;
        this.player.setCarryingParcel(false);
        this.audio.playChime('pickup');
        this.notify('Colis livré !', 'reward');
        this.completeCurrentObjective();
      }
    } else if (obj.type === 'visit_all' && obj.landmarkIds) {
      for (const lid of obj.landmarkIds) {
        if (active.state.visitedLandmarks.includes(lid)) continue;
        const lm = KANDI_LANDMARKS.find((l) => l.id === lid);
        if (lm && Math.hypot(px - lm.x, pz - lm.z) <= lm.radius + 3.5) {
          active.state.visitedLandmarks.push(lid);
          active.state.progress = active.state.visitedLandmarks.length;
          this.audio.playChime('pickup');
          this.notify(`Lieu découvert : ${lm.name} (${active.state.visitedLandmarks.length}/${obj.landmarkIds.length})`, 'info');
          this.syncMissionVisuals();
          if (active.state.visitedLandmarks.length >= obj.landmarkIds.length) {
            this.completeCurrentObjective();
          }
          break;
        }
      }
    }
  }

  private updateFreeDeliveryLogic(): void {
    if (!this.freeDelivery || this.missionMgr.active) return;
    const r = FREE_DELIVERY_ROUTES[this.freeDelivery.routeIdx];
    if (this.freeDelivery.stage === 'pickup') {
      if (Math.hypot(this.player.pos.x - r.fromX, this.player.pos.z - r.fromZ) < 6.5) {
        this.freeDelivery.stage = 'deliver';
        this.player.setCarryingParcel(true);
        this.audio.playChime('pickup');
        this.notify(`Colis pris ! Direction ${r.toName}.`, 'info');
        this.syncMissionVisuals();
      }
    } else {
      if (Math.hypot(this.player.pos.x - r.toX, this.player.pos.z - r.toZ) < 8) {
        this.freeDelivery = null;
        this.player.setCarryingParcel(false);
        this.deliveriesCompleted += 1;
        this.economy.earn(r.reward);
        this.economy.addReputation(5);
        this.audio.playChime('complete');
        this.notify(`Livraison terminée ! +${formatFCFA(r.reward)}`, 'reward');
        this.syncMissionVisuals();
        this.saveGame(true);
      }
    }
  }

  private updatePassengerRideLogic(): void {
    if (!this.activeRide) return;
    const r = PASSENGER_RIDE_ROUTES[this.activeRide.routeIdx];
    if (Math.hypot(this.player.pos.x - r.toX, this.player.pos.z - r.toZ) < 12) {
      this.activeRide = null;
      this.ridesCompleted += 1;
      this.economy.earn(r.reward);
      this.economy.addReputation(6);
      this.audio.playChime('complete');
      this.notify(`Course terminée ! ${r.passenger} arrivé(e) à ${r.toName} (+${formatFCFA(r.reward)})`, 'reward');
      this.syncMissionVisuals();
      this.saveGame(true);
    }
  }

  private completeCurrentObjective(): void {
    const active = this.missionMgr.active;
    if (!active) return;
    const finished = active.advanceObjective();
    if (finished) {
      const done = this.missionMgr.completeActive();
      if (done) {
        this.economy.earn(done.rewardMoney);
        this.economy.addReputation(done.rewardReputation);
        // Update district reputation & mission-giver relation
        const currDist = getDistrictAt(this.player.pos.x, this.player.pos.z);
        this.districtReputation[currDist.id] = (this.districtReputation[currDist.id] ?? 0) + Math.round(done.rewardReputation * 0.6);
        this.npcRelations[done.giverNpcId] = Math.min(100, (this.npcRelations[done.giverNpcId] ?? 0) + 18);
        this.player.setCarryingParcel(false);
        this.audio.playChime('complete');
        const extra = done.unlocksActivity ? ` · Débloqué : ${done.unlocksActivity}` : '';
        this.showBanner(
          `Mission réussie : ${done.title}`,
          `+${done.rewardReputation} réputation${extra}`,
          `+${formatFCFA(done.rewardMoney)}`,
          'complete'
        );
        // Auto-queue next story mission so the player always has a clear objective
        const next = this.missionMgr.getNextMission(this.economy.reputation);
        if (next) {
          this.missionMgr.startMission(next.id);
          this.notify(`Nouvelle mission : ${next.title}`, 'info');
        } else {
          this.notify('Chapitres 1 à 4 terminés ! Continuez vos courses et le commerce dans l’Alibori.', 'reward');
        }
        this.saveGame(true);
      }
    } else {
      this.audio.playChime('pickup');
    }
    this.syncMissionVisuals();
    this.emitSnapshot();
  }

  private syncMissionVisuals(): void {
    const target = this.missionMgr.getTargetPosition();
    if (target) {
      this.triggers.setTarget(target.x, target.z, target.showParcel, 0xfcd116);
      this.npcMgr.setActiveQuestNpc(target.npcId ?? null);
      return;
    }
    if (this.freeDelivery) {
      const r = FREE_DELIVERY_ROUTES[this.freeDelivery.routeIdx];
      const tx = this.freeDelivery.stage === 'pickup' ? r.fromX : r.toX;
      const tz = this.freeDelivery.stage === 'pickup' ? r.fromZ : r.toZ;
      this.triggers.setTarget(tx, tz, this.freeDelivery.stage === 'pickup', 0x38bdf8);
      this.npcMgr.setActiveQuestNpc(null);
      return;
    }
    if (this.activeRide) {
      const r = PASSENGER_RIDE_ROUTES[this.activeRide.routeIdx];
      this.triggers.setTarget(r.toX, r.toZ, false, 0x22c55e);
      this.npcMgr.setActiveQuestNpc(null);
      return;
    }
    this.triggers.setTarget(null, null, false);
    this.npcMgr.setActiveQuestNpc(null);
  }

  private updateInteractionPrompt(): void {
    const px = this.player.pos.x;
    const pz = this.player.pos.z;
    this.currentPrompt = null;
    this.promptAction = null;

    if (this.vehicleCtrl.activeVehicle) {
      const lm = findNearestInteractiveLandmark(px, pz);
      if (lm?.category === 'fuel') {
        this.currentPrompt = {
          key: 'E',
          label: 'Faire le plein & réparer (1 500 FCFA)',
          sublabel: lm.name,
          kind: 'fuel',
        };
        this.promptAction = () => this.repairActiveVehicle();
      }
      return;
    }

    if (this.currentInterior) {
      const def = this.world.interiors.defs[this.currentInterior];
      if (Math.hypot(px - def.exitPos.x, pz - def.exitPos.z) < 2.6) {
        this.currentPrompt = {
          key: 'E',
          label: 'Sortir vers Kandi',
          sublabel: def.name,
          kind: 'door',
        };
        this.promptAction = () => {
          this.player.pos.set(def.doorPos.x, 0, def.doorPos.z + 1.8);
          this.player.yaw = 0;
          this.player.syncTransform();
          this.camCtrl.snapTo(this.player.pos, Math.PI, 4.8, 2.2);
          this.currentInterior = null;
          this.audio.playChime('ui');
        };
        return;
      }
      if (Math.hypot(px - def.actionSpot.pos.x, pz - def.actionSpot.pos.z) < 3.0) {
        this.currentPrompt = {
          key: 'E',
          label: def.actionSpot.label,
          sublabel: def.name,
          kind: 'shop',
        };
        this.promptAction = () => {
          if (def.actionSpot.action === 'rest') {
            if (def.id === 'maquis') {
              if (this.economy.canAfford(400)) {
                this.economy.spend(400);
                this.notify('Repas au Maquis du Carrefour : santé & énergie 100% (-400 FCFA).', 'info');
              } else {
                this.notify('Repas offert par la maison : santé & énergie 100% !', 'info');
              }
              this.player.health = 100;
              this.player.stamina = 100;
              this.audio.playChime('complete');
              this.saveGame(true);
            } else {
              this.player.health = 100;
              this.player.stamina = 100;
              this.world.dayNight.timeOfDay = 7.5;
              this.world.dayNight.dayCount += 1;
              this.audio.playChime('complete');
              this.notify('Repos terminé : santé 100% — Bon matin à Kandi !', 'info');
              this.saveGame(true);
            }
          } else if (def.actionSpot.action === 'missions') {
            this.setMenuTab('missions');
          } else {
            this.setMenuTab('shop');
          }
        };
      }
      return;
    }

    // 0. Check enterable building doors (Home, Market Shop, Garage)
    const door = this.world.interiors.findNearestDoor(px, pz, 3.2);
    if (door) {
      this.currentPrompt = {
        key: 'E',
        label: `Entrer : ${door.name.split(' — ')[0]}`,
        sublabel: 'Intérieur visitable',
        kind: 'door',
      };
      this.promptAction = () => {
        this.currentInterior = door.id;
        this.player.pos.copy(door.spawnPos);
        this.player.yaw = Math.PI;
        this.player.syncTransform();
        this.camCtrl.snapTo(this.player.pos, 0, 1.4, 1.9);
        this.audio.playChime('ui');
        this.notify(`Entrée : ${door.name}`, 'info');
      };
      return;
    }

    // 1. Check nearby NPCs first
    const npc = this.npcMgr.findClosest(px, pz, 4.2);
    if (npc) {
      const activeObj = this.missionMgr.active?.currentObjective;
      const isQuestTarget = Boolean(activeObj?.type === 'talk' && activeObj.npcId === npc.id);
      this.currentPrompt = formatNpcPrompt(npc, isQuestTarget);
      this.promptAction = () => {
        if (npc.isQuestNpc) {
          this.npcRelations[npc.id] = Math.min(100, (this.npcRelations[npc.id] ?? 0) + 4);
        }
        if (isQuestTarget && activeObj?.dialogue) {
          this.dialogue.start(activeObj.dialogue, () => this.completeCurrentObjective());
        } else {
          this.dialogue.start(
            [
              {
                speaker: npc.name,
                role: npc.role,
                text: npc.greetings[Math.floor(Math.random() * npc.greetings.length)],
              },
            ],
            () => {
              if (npc.id === 'mecano') {
                this.setMenuTab('shop');
              }
            }
          );
        }
      };
      return;
    }

    // 2. Check nearby vehicle
    const allVehicles = [...this.vehicles, ...this.traffic.vehicles];
    const nearVeh = findNearestVehicle(allVehicles, px, pz, 4.2);
    if (nearVeh) {
      this.currentPrompt = {
        key: 'F',
        label: `Conduire : ${nearVeh.spec.name}`,
        sublabel: `État ${Math.round(nearVeh.health)}%`,
        kind: 'vehicle',
      };
      this.promptAction = () => this.triggerEnterExitVehicle();
      return;
    }

    // 3. Check nearby shops / garage / market
    const lm = findNearestInteractiveLandmark(px, pz);
    if (lm) {
      this.currentPrompt = {
        key: 'E',
        label: lm.category === 'garage' ? 'Ouvrir le garage & concession' : 'Ouvrir la boutique',
        sublabel: lm.name,
        kind: 'shop',
      };
      this.promptAction = () => this.setMenuTab('shop');
    }
  }

  private notify(text: string, tone: 'info' | 'reward' | 'warning'): void {
    this.notifications.push({ id: this.notifId++, text, tone, ttl: 4.5 });
    if (this.notifications.length > 4) this.notifications.shift();
  }

  private showBanner(title: string, subtitle: string, reward: string | undefined, tone: 'start' | 'complete' | 'fail'): void {
    this.missionBanner = { title, subtitle, reward, tone, ttl: 4.2 };
  }

  private emitSnapshot(): void {
    const active = this.missionMgr.active;
    const obj = active?.currentObjective ?? null;
    const target = this.missionMgr.getTargetPosition();
    let distM: number | null = null;
    if (target) {
      distM = Math.round(Math.hypot(this.player.pos.x - target.x, this.player.pos.z - target.z));
    } else if (this.freeDelivery) {
      const r = FREE_DELIVERY_ROUTES[this.freeDelivery.routeIdx];
      distM = Math.round(
        Math.hypot(
          this.player.pos.x - (this.freeDelivery.stage === 'pickup' ? r.fromX : r.toX),
          this.player.pos.z - (this.freeDelivery.stage === 'pickup' ? r.fromZ : r.toZ)
        )
      );
    } else if (this.activeRide) {
      const r = PASSENGER_RIDE_ROUTES[this.activeRide.routeIdx];
      distM = Math.round(Math.hypot(this.player.pos.x - r.toX, this.player.pos.z - r.toZ));
    }

    const mapEntities: MiniMapEntity[] = [];
    for (const lm of KANDI_LANDMARKS) {
      mapEntities.push({ x: lm.x, z: lm.z, kind: lm.category === 'shop' ? 'shop' : 'landmark', label: lm.name });
    }
    for (const v of this.vehicles) {
      if (v === this.vehicleCtrl.activeVehicle) continue;
      mapEntities.push({ x: v.pos.x, z: v.pos.z, kind: 'vehicle' });
    }
    for (const v of this.traffic.vehicles) {
      if (!v.mesh.visible) continue;
      mapEntities.push({ x: v.pos.x, z: v.pos.z, kind: 'traffic' });
    }
    for (const npc of this.npcMgr.npcs) {
      if (!npc.mesh.visible) continue;
      mapEntities.push({
        x: npc.pos.x,
        z: npc.pos.z,
        kind: npc.isQuestNpc ? 'quest' : 'npc',
      });
    }
    if (target) {
      mapEntities.push({ x: target.x, z: target.z, kind: 'objective' });
    } else if (this.freeDelivery) {
      const r = FREE_DELIVERY_ROUTES[this.freeDelivery.routeIdx];
      mapEntities.push({
        x: this.freeDelivery.stage === 'pickup' ? r.fromX : r.toX,
        z: this.freeDelivery.stage === 'pickup' ? r.fromZ : r.toZ,
        kind: 'objective',
      });
    } else if (this.activeRide) {
      const r = PASSENGER_RIDE_ROUTES[this.activeRide.routeIdx];
      mapEntities.push({ x: r.toX, z: r.toZ, kind: 'objective' });
    }

    const activeV = this.vehicleCtrl.activeVehicle;
    const dist = getDistrictAt(this.player.pos.x, this.player.pos.z);

    this.onSnapshot({
      started: this.started,
      paused: this.paused,
      menuTab: this.menuTab,
      health: Math.round(this.player.health),
      stamina: Math.round(this.player.stamina),
      money: this.economy.money,
      reputation: this.economy.reputation,
      timeOfDay: this.world.dayNight.timeOfDay,
      dayCount: this.world.dayNight.dayCount,
      weather: this.world.weather.current,
      districtName: this.currentInterior
        ? this.world.interiors.defs[this.currentInterior].name
        : dist.name,
      discoveredDistricts: Array.from(this.discoveredDistricts),
      totalDistricts: KANDI_DISTRICTS.length,
      currentInterior: this.currentInterior,
      interiorName: this.currentInterior ? this.world.interiors.defs[this.currentInterior].name : null,
      outfit: this.player.outfit,
      ownedOutfits: Array.from(this.inventory.ownedOutfits),
      ownedVehicles: Array.from(this.inventory.ownedVehicles),
      inventory: this.inventory.getSnapshot(),
      inVehicle: Boolean(activeV),
      vehicleName: activeV ? activeV.spec.name : '',
      vehicleType: activeV ? activeV.spec.type : null,
      speedKmh: activeV ? Math.round(Math.abs(activeV.speed) * 3.6) : 0,
      vehicleHealth: activeV ? Math.round(activeV.health) : 100,
      cameraMode: this.camCtrl.mode,
      crouching: this.player.crouching,
      prompt: this.currentPrompt,
      dialogue: this.dialogue.getCurrent(),
      activeMission:
        active && obj
          ? {
              def: active.def,
              objective: obj,
              progress: Math.round(active.state.progress),
              targetCount: obj.countTarget ?? obj.landmarkIds?.length ?? 1,
              distanceM: distM,
              timeLeftSec: active.def.timeLimitSec
                ? Math.max(0, Math.round(active.def.timeLimitSec - active.state.elapsedSec))
                : null,
            }
          : null,
      completedMissionIds: Array.from(this.missionMgr.completedIds),
      availableMissions: this.missionMgr.getAvailable(this.economy.reputation),
      unlockedActivities: Array.from(this.missionMgr.unlockedActivities),
      deliveriesCompleted: this.deliveriesCompleted,
      deliveryActive: Boolean(this.freeDelivery),
      notifications: this.notifications.map(({ id, text, tone }) => ({ id, text, tone })),
      playerX: this.player.pos.x,
      playerZ: this.player.pos.z,
      playerYaw: this.player.yaw,
      mapEntities,
      settings: { ...this.settings },
      hasSave: this.saveSys.hasSave(),
      chapterComplete: this.missionMgr.isChapterComplete(),
      chapter2Complete: this.missionMgr.isChapter2Complete(),
      chapter3Complete: this.missionMgr.isChapter3Complete(),
      chapter4Complete: this.missionMgr.isChapter4Complete(),
      ridesCompleted: this.ridesCompleted,
      rideActive: Boolean(this.activeRide),
      rideLabel: this.activeRide
        ? `${PASSENGER_RIDE_ROUTES[this.activeRide.routeIdx].passenger} → ${PASSENGER_RIDE_ROUTES[this.activeRide.routeIdx].toName}`
        : null,
      tradeCargo: { ...this.tradeCargo },
      districtReputation: { ...this.districtReputation },
      npcRelations: { ...this.npcRelations },
      vehicleUpgrades: Array.from(this.vehicleUpgrades),
      perfStats: {
        fps: this.loop.fps,
        frameMs: Math.round(this.loop.frameMs * 10) / 10,
        drawCalls: this.sceneMgr.renderer.info.render.calls,
        memoryMb:
          typeof performance !== 'undefined' && 'memory' in performance
            ? Math.round(
                ((performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0) /
                  (1024 * 1024)
              )
            : null,
        loadTimeMs: this.loadTimeMs,
      },
      missionBanner: this.missionBanner
        ? {
            title: this.missionBanner.title,
            subtitle: this.missionBanner.subtitle,
            reward: this.missionBanner.reward,
            tone: this.missionBanner.tone,
          }
        : null,
    });
  }

  public setQuality(q: QualityProfile): void {
    this.applySettings({ quality: q });
  }

  public dispose(): void {
    this.loop.stop();
    window.removeEventListener('keydown', this.keyDownBound);
    window.removeEventListener('keyup', this.keyUpBound);
    this.camCtrl.dispose();
    this.audio.dispose();
    this.assets.dispose();
    this.sceneMgr.dispose();
  }
}
