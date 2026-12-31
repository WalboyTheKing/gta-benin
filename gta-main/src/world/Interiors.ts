import * as THREE from 'three';
import type { InteriorId } from '../types';
import type { AssetManager } from '../core/AssetManager';

export interface InteriorDef {
  id: Exclude<InteriorId, null>;
  name: string;
  doorPos: THREE.Vector3;
  spawnPos: THREE.Vector3;
  exitPos: THREE.Vector3;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  origin: THREE.Vector3;
  actionSpot: { pos: THREE.Vector3; label: string; action: 'rest' | 'shop' | 'outfit' | 'missions' };
}

export class InteriorsManager {
  public readonly group: THREE.Group;
  public readonly defs: Record<Exclude<InteriorId, null>, InteriorDef>;

  constructor(scene: THREE.Scene, assets: AssetManager) {
    this.group = new THREE.Group();
    this.group.name = 'kandi_interiors';
    scene.add(this.group);

    // Place interiors neatly far beneath/aside outside fog range so zero conflict with exterior world
    const homeOrigin = new THREE.Vector3(600, 0, 600);
    const shopOrigin = new THREE.Vector3(640, 0, 600);
    const garageOrigin = new THREE.Vector3(680, 0, 600);
    const maquisOrigin = new THREE.Vector3(720, 0, 600);
    const adminOrigin = new THREE.Vector3(760, 0, 600);
    const atelierOrigin = new THREE.Vector3(800, 0, 600);

    this.defs = {
      home: {
        id: 'home',
        name: 'Maison familiale — Intérieur',
        doorPos: new THREE.Vector3(-38, 0, -31.2),
        spawnPos: new THREE.Vector3(homeOrigin.x, 0, homeOrigin.z + 3.4),
        exitPos: new THREE.Vector3(homeOrigin.x, 0, homeOrigin.z + 4.3),
        bounds: {
          minX: homeOrigin.x - 4.4,
          maxX: homeOrigin.x + 4.4,
          minZ: homeOrigin.z - 4.2,
          maxZ: homeOrigin.z + 4.4,
        },
        origin: homeOrigin,
        actionSpot: { pos: new THREE.Vector3(homeOrigin.x - 2.6, 0, homeOrigin.z - 2.4), label: 'Se reposer (Santé 100% + Matin)', action: 'rest' },
      },
      shop_market: {
        id: 'shop_market',
        name: 'Épicerie Grand Marché — Intérieur',
        doorPos: new THREE.Vector3(21, 0, -13.0),
        spawnPos: new THREE.Vector3(shopOrigin.x, 0, shopOrigin.z + 3.6),
        exitPos: new THREE.Vector3(shopOrigin.x, 0, shopOrigin.z + 4.5),
        bounds: {
          minX: shopOrigin.x - 4.8,
          maxX: shopOrigin.x + 4.8,
          minZ: shopOrigin.z - 4.2,
          maxZ: shopOrigin.z + 4.6,
        },
        origin: shopOrigin,
        actionSpot: { pos: new THREE.Vector3(shopOrigin.x, 0, shopOrigin.z - 1.5), label: 'Parcourir les rayons & acheter', action: 'shop' },
      },
      garage: {
        id: 'garage',
        name: 'Garage Alibori — Atelier',
        doorPos: new THREE.Vector3(-108, 0, -25.4),
        spawnPos: new THREE.Vector3(garageOrigin.x, 0, garageOrigin.z + 4.0),
        exitPos: new THREE.Vector3(garageOrigin.x, 0, garageOrigin.z + 5.0),
        bounds: {
          minX: garageOrigin.x - 5.4,
          maxX: garageOrigin.x + 5.4,
          minZ: garageOrigin.z - 4.6,
          maxZ: garageOrigin.z + 5.1,
        },
        origin: garageOrigin,
        actionSpot: { pos: new THREE.Vector3(garageOrigin.x, 0, garageOrigin.z - 2.0), label: 'Catalogue véhicules & réparation', action: 'shop' },
      },
      maquis: {
        id: 'maquis',
        name: 'Maquis du Carrefour — Salle',
        doorPos: new THREE.Vector3(-21, 0, -28.8),
        spawnPos: new THREE.Vector3(maquisOrigin.x, 0, maquisOrigin.z + 3.6),
        exitPos: new THREE.Vector3(maquisOrigin.x, 0, maquisOrigin.z + 4.5),
        bounds: {
          minX: maquisOrigin.x - 4.8,
          maxX: maquisOrigin.x + 4.8,
          minZ: maquisOrigin.z - 4.2,
          maxZ: maquisOrigin.z + 4.6,
        },
        origin: maquisOrigin,
        actionSpot: { pos: new THREE.Vector3(maquisOrigin.x, 0, maquisOrigin.z - 1.8), label: 'Prendre un repas (Santé 100% · -400 F)', action: 'rest' },
      },
      admin: {
        id: 'admin',
        name: 'Bureau Administratif — Accueil',
        doorPos: new THREE.Vector3(40, 0, 41.6),
        spawnPos: new THREE.Vector3(adminOrigin.x, 0, adminOrigin.z + 3.6),
        exitPos: new THREE.Vector3(adminOrigin.x, 0, adminOrigin.z + 4.5),
        bounds: {
          minX: adminOrigin.x - 4.8,
          maxX: adminOrigin.x + 4.8,
          minZ: adminOrigin.z - 4.2,
          maxZ: adminOrigin.z + 4.6,
        },
        origin: adminOrigin,
        actionSpot: { pos: new THREE.Vector3(adminOrigin.x, 0, adminOrigin.z - 1.8), label: 'Consulter le tableau des contrats', action: 'missions' },
      },
      atelier: {
        id: 'atelier',
        name: 'Atelier de Couture & Pagnes',
        doorPos: new THREE.Vector3(56, 0, -13.4),
        spawnPos: new THREE.Vector3(atelierOrigin.x, 0, atelierOrigin.z + 3.4),
        exitPos: new THREE.Vector3(atelierOrigin.x, 0, atelierOrigin.z + 4.3),
        bounds: {
          minX: atelierOrigin.x - 4.4,
          maxX: atelierOrigin.x + 4.4,
          minZ: atelierOrigin.z - 4.1,
          maxZ: atelierOrigin.z + 4.4,
        },
        origin: atelierOrigin,
        actionSpot: { pos: new THREE.Vector3(atelierOrigin.x, 0, atelierOrigin.z - 1.5), label: 'Tenues, pagnes & boutique', action: 'shop' },
      },
    };

    this.buildRoom(homeOrigin, 10, 10, 3.8, assets, 'home');
    this.buildRoom(shopOrigin, 11, 10, 3.9, assets, 'shop_market');
    this.buildRoom(garageOrigin, 12, 11, 4.4, assets, 'garage');
    this.buildRoom(maquisOrigin, 11, 10, 3.8, assets, 'maquis');
    this.buildRoom(adminOrigin, 11, 10, 4.0, assets, 'admin');
    this.buildRoom(atelierOrigin, 10, 10, 3.8, assets, 'atelier');
  }

  private buildRoom(
    origin: THREE.Vector3,
    w: number,
    d: number,
    h: number,
    assets: AssetManager,
    kind: Exclude<InteriorId, null>
  ): void {
    const r = new THREE.Group();
    r.position.copy(origin);

    // Floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      kind === 'garage' ? assets.materials.concrete : assets.materials.paving
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    r.add(floor);

    // Walls
    const wallMat =
      kind === 'home'
        ? assets.materials.plasterWarm
        : kind === 'shop_market'
          ? assets.materials.plasterWhite
          : assets.materials.plasterOchre;

    const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.35), wallMat);
    back.position.set(0, h / 2, -d / 2);
    r.add(back);
    const front = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.35), wallMat);
    front.position.set(0, h / 2, d / 2);
    r.add(front);
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.35, h, d), wallMat);
    left.position.set(-w / 2, h / 2, 0);
    r.add(left);
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.35, h, d), wallMat);
    right.position.set(w / 2, h / 2, 0);
    r.add(right);

    // Ceiling
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, d), assets.materials.plasterWhite);
    ceil.position.y = h + 0.12;
    r.add(ceil);

    // Soft interior ceiling light (local)
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.12, 0.5),
      new THREE.MeshBasicMaterial({ color: 0xfff3d1 })
    );
    lamp.position.y = h - 0.08;
    r.add(lamp);
    const light = new THREE.PointLight(0xffdfb0, 18, 18, 1.5);
    light.position.y = h - 0.6;
    r.add(light);

    // Exit door visual
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.3, 0.16), assets.materials.wood);
    door.position.set(0, 1.15, d / 2 - 0.15);
    r.add(door);
    const exitMat = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 1.0),
      new THREE.MeshBasicMaterial({ color: 0xe5a93b })
    );
    exitMat.rotation.x = -Math.PI / 2;
    exitMat.position.set(0, 0.04, d / 2 - 0.8);
    r.add(exitMat);

    // Kind-specific furniture & props
    if (kind === 'home') {
      // Woven pagne rug
      const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.8), assets.materials.pagne);
      rug.rotation.x = -Math.PI / 2;
      rug.position.set(0, 0.03, 0);
      r.add(rug);

      // Bed in corner
      const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.45, 2.4), assets.materials.wood);
      bedFrame.position.set(-2.8, 0.225, -2.8);
      const mattress = new THREE.Mesh(
        new THREE.BoxGeometry(1.85, 0.28, 2.25),
        new THREE.MeshStandardMaterial({ color: 0xe8e2d0, roughness: 0.9 })
      );
      mattress.position.set(-2.8, 0.56, -2.8);
      const pillow = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.18, 0.48),
        assets.materials.beninGreen
      );
      pillow.position.set(-2.8, 0.76, -3.55);
      r.add(bedFrame, mattress, pillow);

      // Table & chairs
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.78, 1.0), assets.materials.wood);
      table.position.set(1.8, 0.39, -1.8);
      r.add(table);

      // Framed wall art
      const art = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 1.1, 0.08),
        assets.materials.pagne
      );
      art.position.set(0, 2.1, -d / 2 + 0.22);
      r.add(art);
    } else if (kind === 'shop_market') {
      // Sales counter
      const counter = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.0, 1.0), assets.materials.wood);
      counter.position.set(0, 0.5, -1.6);
      r.add(counter);

      // Stocked wall shelves
      const colors = [0xd69e2e, 0xa63c2e, 0x246b47, 0x2c5d92];
      for (let side of [-1, 1]) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.4, 5.2), assets.materials.darkMetal);
        shelf.position.set(side * 4.4, 1.2, -1.0);
        r.add(shelf);
        for (let i = 0; i < 6; i++) {
          const item = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, 0.35, 0.55),
            new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.7 })
          );
          item.position.set(side * 4.15, 0.7 + Math.floor(i / 3) * 0.85, -2.5 + (i % 3) * 1.4);
          r.add(item);
        }
      }
      // Rice sacks
      for (let i = 0; i < 3; i++) {
        const sack = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.38, 0.65, 8),
          new THREE.MeshStandardMaterial({ color: 0xd8be94, roughness: 0.94 })
        );
        sack.position.set(-2.4 + i * 0.95, 0.325, -3.5);
        r.add(sack);
      }
    } else if (kind === 'garage') {
      // Workbench & tool rack
      const bench = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.95, 1.1), assets.materials.darkMetal);
      bench.position.set(0, 0.475, -3.8);
      r.add(bench);

      // Oil drums & spare tires
      const drumColors = [0x1b5e3f, 0xc93a2b, 0xe5a93b];
      for (let i = 0; i < 3; i++) {
        const drum = new THREE.Mesh(
          new THREE.CylinderGeometry(0.34, 0.34, 0.96, 10),
          new THREE.MeshStandardMaterial({ color: drumColors[i], roughness: 0.48, metalness: 0.45 })
        );
        drum.position.set(-4.2, 0.48, -2.2 + i * 1.1);
        r.add(drum);
      }

      for (let i = 0; i < 3; i++) {
        const tire = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.13, 8, 14), assets.materials.rubber);
        tire.rotation.x = Math.PI / 2;
        tire.position.set(4.2, 0.13 + i * 0.24, -1.8);
        r.add(tire);
      }
    } else if (kind === 'maquis') {
      // Bar counter
      const bar = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.05, 0.9), assets.materials.wood);
      bar.position.set(0, 0.525, -2.5);
      r.add(bar);
      // Warm dining tables & stools
      for (const tx of [-2.8, 2.8]) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 12), assets.materials.wood);
        t.position.set(tx, 0.78, 0.8);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.28, 0.76, 8), assets.materials.darkMetal);
        leg.position.set(tx, 0.38, 0.8);
        r.add(t, leg);
        for (const ox of [-0.95, 0.95]) {
          const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.46, 8), assets.materials.darkMetal);
          stool.position.set(tx + ox, 0.23, 0.8);
          r.add(stool);
        }
      }
      // Colorful Benin bottles on back shelf
      const bColors = [0xd94f30, 0x1b5e3f, 0xe5a93b, 0x2c5d92];
      for (let i = 0; i < 6; i++) {
        const bottle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.09, 0.36, 7),
          new THREE.MeshStandardMaterial({ color: bColors[i % bColors.length], roughness: 0.3 })
        );
        bottle.position.set(-1.8 + i * 0.72, 1.24, -2.6);
        r.add(bottle);
      }
    } else if (kind === 'admin') {
      // Reception desk & Benin flag accent panel
      const desk = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.95, 1.0), assets.materials.wood);
      desk.position.set(0, 0.475, -1.9);
      r.add(desk);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.4, 0.08), assets.materials.beninGreen);
      panel.position.set(0, 2.2, -d / 2 + 0.22);
      const accentBar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.35, 0.09), assets.materials.beninYellow);
      accentBar.position.set(0, 2.2, -d / 2 + 0.24);
      r.add(panel, accentBar);
      // Filing cabinets & waiting bench
      for (const cx of [-4.2, 4.2]) {
        const cab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 0.7), assets.materials.darkMetal);
        cab.position.set(cx, 0.9, -3.5);
        r.add(cab);
      }
      const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 0.65), assets.materials.wood);
      bench.position.set(0, 0.225, 2.2);
      r.add(bench);
    } else if (kind === 'atelier') {
      // Cutting table with folded pagne fabric stacks
      const cutTable = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.9, 1.4), assets.materials.wood);
      cutTable.position.set(0, 0.45, -1.5);
      r.add(cutTable);
      const clothColors = [0xc94f34, 0xfcd116, 0x1b5e3f, 0x2c5d92];
      for (let i = 0; i < 4; i++) {
        const bolt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.95, 8),
          new THREE.MeshStandardMaterial({ color: clothColors[i], roughness: 0.85 })
        );
        bolt.rotation.z = Math.PI / 2;
        bolt.position.set(-1.1 + i * 0.74, 1.04, -1.5);
        r.add(bolt);
      }
      // Wall display pagne tapestry
      const tapestry = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.0, 0.08), assets.materials.pagne);
      tapestry.position.set(0, 2.1, -d / 2 + 0.22);
      r.add(tapestry);
      const sewingBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.38, 0.32), assets.materials.darkMetal);
      sewingBox.position.set(1.2, 1.09, -1.5);
      r.add(sewingBox);
    }

    this.group.add(r);
  }

  public clampPlayer(interior: Exclude<InteriorId, null>, x: number, z: number): { x: number; z: number } {
    const b = this.defs[interior].bounds;
    return {
      x: Math.max(b.minX, Math.min(b.maxX, x)),
      z: Math.max(b.minZ, Math.min(b.maxZ, z)),
    };
  }

  public findNearestDoor(x: number, z: number, maxDist = 3.2): InteriorDef | null {
    for (const def of Object.values(this.defs)) {
      if (Math.hypot(x - def.doorPos.x, z - def.doorPos.z) < maxDist) {
        return def;
      }
    }
    return null;
  }
}
