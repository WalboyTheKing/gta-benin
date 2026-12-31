import * as THREE from 'three';
import type { AABB } from '../types';
import type { AssetManager } from '../core/AssetManager';
import type { WorldChunks } from './WorldChunks';

function addSmallCollider(colliders: AABB[], x: number, z: number, r: number, h: number) {
  colliders.push({
    minX: x - r,
    maxX: x + r,
    minZ: z - r,
    maxZ: z + r,
    height: h,
    kind: 'prop',
  });
}

function makeWoodenBench(assets: AssetManager): THREE.Group {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.55), assets.materials.wood);
  seat.position.y = 0.48;
  seat.castShadow = true;
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.08), assets.materials.wood);
  back.position.set(0, 0.78, -0.24);
  g.add(back);
  for (const lx of [-0.85, 0.85]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.5), assets.materials.darkMetal);
    leg.position.set(lx, 0.24, 0);
    g.add(leg);
  }
  return g;
}

function makeBarrel(assets: AssetManager, colorHex: number): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.92, 10),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.52, metalness: 0.45 })
  );
  m.position.y = 0.46;
  m.castShadow = true;
  return m;
}

function makeGoalpost(assets: AssetManager): THREE.Group {
  const g = new THREE.Group();
  const postMat = assets.materials.plasterWhite;
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.35, 6), postMat);
  postL.position.set(-2.2, 1.175, 0);
  const postR = postL.clone();
  postR.position.x = 2.2;
  const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.52, 6), postMat);
  cross.rotation.z = Math.PI / 2;
  cross.position.set(0, 2.35, 0);
  const net = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 2.25, 1.1),
    new THREE.MeshBasicMaterial({ color: 0xdedad0, wireframe: true, transparent: true, opacity: 0.35 })
  );
  net.position.set(0, 1.15, -0.55);
  g.add(postL, postR, cross, net);
  return g;
}

function makePagneRack(assets: AssetManager): THREE.Group {
  const g = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.1, 6);
  const l = new THREE.Mesh(postGeo, assets.materials.wood);
  l.position.set(-1.1, 1.05, 0);
  const r = l.clone();
  r.position.x = 1.1;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 6), assets.materials.wood);
  bar.rotation.z = Math.PI / 2;
  bar.position.y = 2.02;
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.4), assets.materials.pagne);
  cloth.position.set(0, 1.3, 0);
  cloth.castShadow = true;
  g.add(l, r, bar, cloth);
  return g;
}

function makeUmbrella(assets: AssetManager, tarpMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6), assets.materials.darkMetal);
  pole.position.y = 1.3;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.85, 0.65, 8), tarpMat);
  cap.position.y = 2.65;
  cap.castShadow = true;
  g.add(pole, cap);
  return g;
}

function makeTireStack(assets: AssetManager): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.12, 8, 14), assets.materials.rubber);
    tire.rotation.x = Math.PI / 2;
    tire.position.y = 0.12 + i * 0.22;
    tire.castShadow = true;
    g.add(tire);
  }
  return g;
}

export function buildDistrictProps(assets: AssetManager, chunks: WorldChunks): AABB[] {
  const colliders: AABB[] = [];

  const place = (x: number, z: number, rotY: number, obj: THREE.Object3D, colliderR = 0, colliderH = 1.6) => {
    obj.position.set(x, 0, z);
    obj.rotation.y = rotY;
    chunks.addToChunk(x, z, obj);
    if (colliderR > 0) addSmallCollider(colliders, x, z, colliderR, colliderH);
  };

  // === 1. ROND-POINT CENTRAL: Bollards, planters & benches ===
  const bollardGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.72, 8);
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const bx = Math.cos(ang) * 7.2;
    const bz = Math.sin(ang) * 7.2;
    const bollard = new THREE.Mesh(bollardGeo, i % 2 === 0 ? assets.materials.beninYellow : assets.materials.darkMetal);
    bollard.position.set(bx, 0.36, bz);
    chunks.addToChunk(bx, bz, bollard);
  }
  // Potted palms/shrubs on the roundabout island
  const potGeo = new THREE.CylinderGeometry(0.55, 0.42, 0.7, 8);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const px = Math.cos(ang) * 4.4;
    const pz = Math.sin(ang) * 4.4;
    const grp = new THREE.Group();
    const pot = new THREE.Mesh(potGeo, assets.materials.plasterTerracotta);
    pot.position.y = 0.7;
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.75, 0),
      new THREE.MeshStandardMaterial({ color: 0x3b6e35, roughness: 0.85 })
    );
    bush.position.y = 1.38;
    grp.add(pot, bush);
    place(px, pz, 0, grp);
  }

  // === 2. GRAND MARCHÉ: Wax-pagne racks, umbrellas, crates, benches ===
  place(28, -22, 0.2, makePagneRack(assets), 0.7, 2.0);
  place(48, -22, -0.15, makePagneRack(assets), 0.7, 2.0);
  place(22, -46, 0, makeUmbrella(assets, assets.materials.tarpGold), 0.3, 2.5);
  place(52, -46, 0, makeUmbrella(assets, assets.materials.tarpRed), 0.3, 2.5);
  place(38, -53, 0, makeUmbrella(assets, assets.materials.tarpBlue), 0.3, 2.5);
  place(32, -23, 0, makeWoodenBench(assets));
  place(44, -23, 0, makeWoodenBench(assets));

  // Stacked produce crates near Épicerie
  const crateGeo = new THREE.BoxGeometry(0.75, 0.55, 0.65);
  for (let i = 0; i < 4; i++) {
    const crate = new THREE.Mesh(crateGeo, assets.materials.wood);
    crate.position.set(14.5 + (i % 2) * 0.85, 0.275 + Math.floor(i / 2) * 0.55, -24);
    crate.castShadow = true;
    chunks.addToChunk(15, -24, crate);
  }

  // === 3. STATION-SERVICE: Price totem, tire stacks, oil drums ===
  const totem = new THREE.Group();
  const totemBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 4.4, 0.42),
    new THREE.MeshStandardMaterial({ map: assets.createFuelBoardTexture(), roughness: 0.35 })
  );
  totemBody.position.y = 2.4;
  totemBody.castShadow = true;
  const totemBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.45, 0.8), assets.materials.concrete);
  totemBase.position.y = 0.225;
  totem.add(totemBase, totemBody);
  place(-22, 41, Math.PI * 0.8, totem, 0.8, 4.5);
  place(-44, 37, 0, makeTireStack(assets), 0.4, 0.8);
  place(-44, 39.2, 0, makeBarrel(assets, 0x1b5e3f), 0.35, 1.0);
  place(-43, 39.4, 0, makeBarrel(assets, 0xc93a2b), 0.35, 1.0);

  // === 4. GARE ROUTIÈRE & GARAGE: Benches, luggage, drums, tires ===
  place(-102, -44, 0, makeWoodenBench(assets));
  place(-108, -44, 0, makeWoodenBench(assets));
  place(-116, -27, 0, makeTireStack(assets), 0.4, 0.8);
  place(-114.5, -27, 0, makeTireStack(assets), 0.4, 0.8);
  place(-99, -29, 0, makeBarrel(assets, 0x26547c), 0.35, 1.0);
  place(-98, -28.6, 0, makeBarrel(assets, 0xe5a93b), 0.35, 1.0);

  // Travel bags stack waiting for buses
  const bagColors = [0x8c3a2b, 0x2d5478, 0x56693a];
  for (let i = 0; i < 3; i++) {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.42, 0.48),
      new THREE.MeshStandardMaterial({ color: bagColors[i], roughness: 0.85 })
    );
    bag.position.set(-104 + i * 0.72, 0.21, -45.5);
    chunks.addToChunk(-104, -45.5, bag);
  }

  // === 5. ZONE ADMINISTRATIVE: Concrete benches & green hedges ===
  place(32, 36, Math.PI / 2, makeWoodenBench(assets));
  place(48, 36, -Math.PI / 2, makeWoodenBench(assets));
  const hedgeGeo = new THREE.BoxGeometry(5.5, 0.85, 0.9);
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2d5a34, roughness: 0.9 });
  for (const hx of [31, 49]) {
    const h = new THREE.Mesh(hedgeGeo, hedgeMat);
    h.position.set(hx, 0.425, 22);
    h.castShadow = true;
    chunks.addToChunk(hx, 22, h);
    addSmallCollider(colliders, hx, 22, 1.1, 0.9);
  }

  // === 6. ÉCOLE PRIMAIRE: Sports yard soccer goalposts & bench ===
  place(104, -22, Math.PI, makeGoalpost(assets), 0, 2.4);
  place(104, -39, 0, makeGoalpost(assets), 0, 2.4);
  place(94, -34, Math.PI / 2, makeWoodenBench(assets));

  // === 7. CENTRE DE SANTÉ: Patient benches & shade umbrella ===
  place(-104, 34, 0, makeWoodenBench(assets));
  place(-114, 34, 0, makeWoodenBench(assets));
  place(-114, 36, 0, makeUmbrella(assets, assets.materials.tarpGreen), 0.3, 2.5);

  // === 8. QUARTIERS RÉSIDENTIELS: Water barrels & wooden stools ===
  const compoundProps: Array<[number, number]> = [
    [-33, -31],
    [-44, -33],
    [-25, -94],
    [32, -94],
    [-32, 94],
    [34, 94],
    [94, 34],
  ];
  compoundProps.forEach(([x, z], i) => {
    place(x, z, i * 0.5, makeBarrel(assets, i % 2 === 0 ? 0x1e5c8a : 0x2c6e49), 0.35, 1.0);
    place(x + 1.2, z + 0.5, i * 0.7, makeWoodenBench(assets));
  });

  // === 9. RNIE 2 roadside vendor umbrellas & benches ===
  place(12, 24, 0, makeUmbrella(assets, assets.materials.tarpBlue));
  place(-12, -46, 0, makeUmbrella(assets, assets.materials.tarpRed));
  place(12, -42, 0, makeWoodenBench(assets));

  // === 10. Grand Marché lively produce baskets & decorative parked Zémidjan motos ===
  const basketGeo = new THREE.CylinderGeometry(0.34, 0.24, 0.34, 10);
  const fruitColors = [0xd64531, 0xeb9b2f, 0x4b8036, 0xf2cd3c, 0x9c4628];
  for (let i = 0; i < 6; i++) {
    const bx = 24 + i * 2.2;
    const bz = -34 + (i % 2) * 1.4;
    const basket = new THREE.Mesh(basketGeo, assets.materials.wood);
    basket.position.set(bx, 0.17, bz);
    basket.castShadow = true;
    const fill = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 8, 6),
      new THREE.MeshStandardMaterial({ color: fruitColors[i % fruitColors.length], roughness: 0.72 })
    );
    fill.scale.y = 0.45;
    fill.position.set(bx, 0.35, bz);
    chunks.addToChunk(bx, bz, basket);
    chunks.addToChunk(bx, bz, fill);
  }
  // Decorative parked market motos near Épicerie apron
  const motoSpots: Array<[number, number, number]> = [[14, -30, 0.4], [14, -33, 0.55]];
  for (const [mx, mz, mr] of motoSpots) {
    const mg = new THREE.Group();
    const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 6, 12), assets.materials.rubber);
    w1.position.set(0, 0.28, 0.62);
    w1.rotation.y = Math.PI / 2;
    const w2 = w1.clone();
    w2.position.z = -0.62;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 1.1), assets.materials.beninYellow);
    frame.position.set(0, 0.62, 0);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.66, 6), assets.materials.darkMetal);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.96, 0.48);
    mg.add(w1, w2, frame, bar);
    place(mx, mz, mr, mg, 0.6, 1.1);
  }

  // === 11. Enterable Doorstep Mats (visual signifiers for all 6 enterable interiors) ===
  const doorSpots: Array<[number, number, number]> = [
    [-38, -31.2, 0],   // Maison familiale front door
    [21, -13.0, 0],    // Épicerie Grand Marché
    [-108, -25.4, 0],  // Garage Alibori
    [-21, -28.8, 0],   // Maquis du Carrefour
    [40, 41.6, 0],     // Administration Locale
    [56, -13.4, 0],    // Atelier Couture
  ];
  const matGeo = new THREE.PlaneGeometry(2.2, 1.2);
  matGeo.rotateX(-Math.PI / 2);
  const matMat = new THREE.MeshStandardMaterial({
    color: 0xe5a93b,
    emissive: 0xe5a93b,
    emissiveIntensity: 0.28,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  for (const [dx, dz, rot] of doorSpots) {
    const m = new THREE.Mesh(matGeo, matMat);
    m.position.set(dx, 0.08, dz);
    m.rotation.y = rot;
    chunks.addToChunk(dx, dz, m);
  }

  return colliders;
}
