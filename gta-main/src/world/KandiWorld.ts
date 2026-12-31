import * as THREE from 'three';
import type { AABB, WeatherType } from '../types';
import type { AssetManager } from '../core/AssetManager';
import { TERRAIN_SIZE } from './KandiData';
import { WorldChunks } from './WorldChunks';
import { buildRoads } from './Roads';
import { buildKandiBuildings } from './Buildings';
import { buildVegetation } from './Vegetation';
import { buildDistrictProps } from './DistrictProps';
import { buildNorthCorridor } from './NorthCorridor';
import { InteriorsManager } from './Interiors';
import { DayNightCycle } from './DayNightCycle';
import { WeatherSystem } from './Weather';

export class KandiWorld {
  public readonly group: THREE.Group;
  public readonly chunks: WorldChunks;
  public readonly colliders: AABB[] = [];
  public readonly interiors: InteriorsManager;
  public readonly dayNight: DayNightCycle;
  public readonly weather: WeatherSystem;
  private readonly assets: AssetManager;

  constructor(scene: THREE.Scene, assets: AssetManager, isSoftwareGl: boolean) {
    this.assets = assets;
    this.group = new THREE.Group();
    this.group.name = 'kandi_world';
    scene.add(this.group);

    this.chunks = new WorldChunks(this.group, 75);

    // Wide savanna ground extending smoothly into horizon fog
    const savannaGeo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE);
    savannaGeo.rotateX(-Math.PI / 2);
    const savanna = new THREE.Mesh(savannaGeo, assets.materials.savanna);
    savanna.position.y = -0.02;
    savanna.receiveShadow = true;
    this.group.add(savanna);

    // Central town laterite earth apron (slightly raised so no z-fighting)
    const townGroundGeo = new THREE.PlaneGeometry(340, 340);
    townGroundGeo.rotateX(-Math.PI / 2);
    const townGround = new THREE.Mesh(townGroundGeo, assets.materials.laterite);
    townGround.position.y = 0.0;
    townGround.receiveShadow = true;
    this.group.add(townGround);

    // Roads, roundabout & streetlamps
    const roads = buildRoads(assets, !isSoftwareGl);
    this.group.add(roads.group);

    // Roundabout central island collision circle approximated as box
    this.colliders.push({
      minX: -6.8,
      maxX: 6.8,
      minZ: -6.8,
      maxZ: 6.8,
      height: 4.5,
      kind: 'prop',
    });

    // Buildings & landmarks
    const buildingColliders = buildKandiBuildings(assets, this.chunks);
    this.colliders.push(...buildingColliders);

    // Lived-in district details (Phase 2)
    const propColliders = buildDistrictProps(assets, this.chunks);
    this.colliders.push(...propColliders);

    // RNIE 2 North Expansion Corridor toward Angaradébou (Phase 3)
    const northColliders = buildNorthCorridor(assets, this.chunks);
    this.colliders.push(...northColliders);

    // Enterable interior rooms (Home, Market Shop, Garage)
    this.interiors = new InteriorsManager(scene, assets);

    // Vegetation & natural horizon rocks
    const veg = buildVegetation(assets, buildingColliders);
    this.group.add(veg.group);
    this.colliders.push(...veg.colliders);

    // Dynamic sky / lighting / weather
    this.dayNight = new DayNightCycle(
      scene,
      roads.lampMaterials,
      roads.lampLights,
      assets.materials.windowGlass,
      isSoftwareGl
    );
    this.weather = new WeatherSystem(scene);
  }

  public resolveCircleCollision(x: number, z: number, radius: number): { x: number; z: number; hit: boolean; hitKind?: AABB['kind'] } {
    let rx = x;
    let rz = z;
    let hit = false;
    let hitKind: AABB['kind'];

    for (let i = 0; i < this.colliders.length; i++) {
      const b = this.colliders[i];
      const closestX = Math.max(b.minX, Math.min(rx, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(rz, b.maxZ));
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        hit = true;
        hitKind = b.kind;
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          rx += (dx / dist) * push;
          rz += (dz / dist) * push;
        } else {
          // Inside box: push out along nearest edge
          const penLeft = rx - b.minX;
          const penRight = b.maxX - rx;
          const penTop = rz - b.minZ;
          const penBottom = b.maxZ - rz;
          const m = Math.min(penLeft, penRight, penTop, penBottom);
          if (m === penLeft) rx = b.minX - radius;
          else if (m === penRight) rx = b.maxX + radius;
          else if (m === penTop) rz = b.minZ - radius;
          else rz = b.maxZ + radius;
        }
      }
    }

    // Soft perimeter around Kandi, opening cleanly north along RNIE 2 to Angaradébou & Guéné
    if (rz > 160 && rz <= 560 && Math.abs(rx) <= 52) {
      // Inside open north expansion corridor
    } else if (rz > 560) {
      rz = 560;
      rx = Math.max(-52, Math.min(52, rx));
      hit = true;
    } else {
      const maxBound = 192;
      if (Math.hypot(rx, rz) > maxBound) {
        const ang = Math.atan2(rz, rx);
        rx = Math.cos(ang) * maxBound;
        rz = Math.sin(ang) * maxBound;
        hit = true;
      }
    }

    return { x: rx, z: rz, hit, hitKind };
  }

  public update(dt: number, focusX: number, focusZ: number, activeRadius: number, paused: boolean, indoors = false): void {
    this.weather.update(dt, focusX, focusZ, this.assets, paused, indoors);
    this.dayNight.update(dt, focusX, focusZ, this.weather.current, paused);
    this.chunks.updateVisibility(focusX, focusZ, activeRadius);
  }

  public setWeather(w: WeatherType): void {
    this.weather.setWeather(w);
  }
}
