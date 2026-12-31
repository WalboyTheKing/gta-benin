import * as THREE from 'three';
import type { AABB } from '../types';
import type { AssetManager } from '../core/AssetManager';
import type { WorldChunks } from './WorldChunks';

function addBoxCollider(colliders: AABB[], x: number, z: number, w: number, d: number, h: number, kind: AABB['kind'] = 'building') {
  colliders.push({
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
    height: h,
    kind,
  });
}

function makeHouse(
  assets: AssetManager,
  w: number,
  d: number,
  h: number,
  wallMat: THREE.Material,
  roofMat: THREE.Material,
  withVeranda: boolean
): THREE.Group {
  const g = new THREE.Group();

  // Foundation plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.36, d + 0.5), assets.materials.concrete);
  plinth.position.y = 0.18;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Main body
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = 0.36 + h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Entry step & timber doorframe
  const step = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 0.65), assets.materials.concrete);
  step.position.set(0, 0.11, d / 2 + 0.34);
  step.receiveShadow = true;
  g.add(step);
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 2.34, 0.14), assets.materials.concrete);
  doorFrame.position.set(0, 0.36 + 1.17, d / 2 + 0.02);
  g.add(doorFrame);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.2, 0.18), assets.materials.wood);
  door.position.set(0, 0.36 + 1.1, d / 2 + 0.05);
  g.add(door);

  // Corner pilasters for crisp architectural silhouette
  const pilGeo = new THREE.BoxGeometry(0.32, h + 0.08, 0.32);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pil = new THREE.Mesh(pilGeo, assets.materials.plasterWhite);
      pil.position.set(sx * (w / 2 - 0.04), 0.36 + h / 2, sz * (d / 2 - 0.04));
      g.add(pil);
    }
  }

  // Recessed windows with glowing night glass & wooden shutters
  const winCount = Math.max(1, Math.floor((w - 2.4) / 3.2));
  for (let i = 0; i < winCount; i++) {
    const wx = winCount === 1 ? -w * 0.28 : -w * 0.34 + i * (w * 0.68 / Math.max(1, winCount - 1));
    if (Math.abs(wx) < 1.2) continue;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.34, 1.22, 0.14), assets.materials.concrete);
    frame.position.set(wx, 0.36 + h * 0.56, d / 2 + 0.03);
    g.add(frame);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.12, 0.28), assets.materials.concrete);
    sill.position.set(wx, 0.36 + h * 0.56 - 0.64, d / 2 + 0.09);
    g.add(sill);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.96, 0.18), assets.materials.windowGlass);
    pane.position.set(wx, 0.36 + h * 0.56, d / 2 + 0.04);
    g.add(pane);
    // Flanking timber shutters
    for (const ss of [-1, 1]) {
      const shut = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.0, 0.06), assets.materials.wood);
      shut.position.set(wx + ss * 0.72, 0.36 + h * 0.56, d / 2 + 0.09);
      g.add(shut);
    }
  }

  // Pitched corrugated tin roof (two angled slabs)
  const overhang = 0.75;
  const slopeAngle = 0.24;
  const halfSpan = (d / 2 + overhang) / Math.cos(slopeAngle);
  const roofH = Math.tan(slopeAngle) * (d / 2 + overhang);
  const roofGeo = new THREE.BoxGeometry(w + overhang * 2, 0.14, halfSpan);

  const frontSlope = new THREE.Mesh(roofGeo, roofMat);
  frontSlope.position.set(0, 0.36 + h + roofH * 0.45, (d / 2 + overhang) * 0.48);
  frontSlope.rotation.x = slopeAngle;
  frontSlope.castShadow = true;
  frontSlope.receiveShadow = true;
  g.add(frontSlope);

  const backSlope = new THREE.Mesh(roofGeo, roofMat);
  backSlope.position.set(0, 0.36 + h + roofH * 0.45, -(d / 2 + overhang) * 0.48);
  backSlope.rotation.x = -slopeAngle;
  backSlope.castShadow = true;
  backSlope.receiveShadow = true;
  g.add(backSlope);

  // Ridge beam
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + overhang * 2, 0.18, 0.26), assets.materials.darkMetal);
  ridge.position.y = 0.36 + h + roofH + 0.02;
  g.add(ridge);

  // Veranda awning + posts
  if (withVeranda) {
    const aw = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.12, 2.1), roofMat);
    aw.position.set(0, 0.36 + 2.65, d / 2 + 1.0);
    aw.rotation.x = 0.12;
    aw.castShadow = true;
    g.add(aw);

    const postGeo = new THREE.CylinderGeometry(0.08, 0.09, 2.6, 6);
    for (const px of [-w / 2 + 0.8, 0, w / 2 - 0.8]) {
      const post = new THREE.Mesh(postGeo, assets.materials.darkMetal);
      post.position.set(px, 1.4, d / 2 + 1.85);
      g.add(post);
    }
  }

  return g;
}

function makeCommercialBuilding(
  assets: AssetManager,
  w: number,
  d: number,
  h: number,
  facadeMat: THREE.Material,
  wallMat: THREE.Material,
  signTitle: string,
  signSub: string,
  signBg: string,
  signAccent: string
): THREE.Group {
  const g = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.4, d + 0.8), assets.materials.concrete);
  plinth.position.y = 0.2;
  plinth.receiveShadow = true;
  g.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = 0.4 + h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Windowed facade overlay on front & back
  const facadeFront = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, h - 0.6), facadeMat);
  facadeFront.position.set(0, 0.4 + h / 2, d / 2 + 0.04);
  g.add(facadeFront);

  // Vertical pilasters + mid-floor molding band
  const pilasterGeo = new THREE.BoxGeometry(0.38, h, 0.28);
  for (const px of [-w / 2 + 0.18, 0, w / 2 - 0.18]) {
    const p = new THREE.Mesh(pilasterGeo, assets.materials.plasterWhite);
    p.position.set(px, 0.4 + h / 2, d / 2 + 0.08);
    g.add(p);
  }
  const corniceBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.65, 0.24, d + 0.65), assets.materials.plasterWhite);
  corniceBand.position.y = 0.4 + h + 0.62;
  g.add(corniceBand);

  // Parapet cornice
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.55, d + 0.5), assets.materials.concrete);
  parapet.position.y = 0.4 + h + 0.25;
  parapet.castShadow = true;
  g.add(parapet);

  // Rooftop water tank & compact solar array (authentic Benin skyline accent)
  const tankStand = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 1.4), assets.materials.darkMetal);
  tankStand.position.set(w * 0.28, 0.4 + h + 1.0, -d * 0.2);
  g.add(tankStand);
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 1.45, 12),
    new THREE.MeshStandardMaterial({ color: 0x1c242b, roughness: 0.45, metalness: 0.2 })
  );
  tank.position.set(w * 0.28, 0.4 + h + 2.25, -d * 0.2);
  tank.castShadow = true;
  g.add(tank);
  const solar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 1.2), assets.materials.solarPanel);
  solar.position.set(-w * 0.24, 0.4 + h + 0.92, -d * 0.1);
  solar.rotation.x = 0.26;
  g.add(solar);

  // Shopfront canopy + support posts
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.16, 2.2), assets.materials.tin);
  canopy.position.set(0, 3.2, d / 2 + 1.1);
  canopy.castShadow = true;
  g.add(canopy);
  for (const cx of [-w * 0.42, w * 0.42]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 3.16, 6), assets.materials.darkMetal);
    post.position.set(cx, 1.58, d / 2 + 2.02);
    g.add(post);
  }

  // Front sign fascia
  const signTex = assets.createSignTexture(signTitle, signSub, signBg, '#ffffff', signAccent);
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(w - 0.6, 8.2), 1.35, 0.22),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45, metalness: 0.1 })
  );
  signMesh.position.set(0, 3.95, d / 2 + 1.9);
  g.add(signMesh);

  return g;
}

function makeMarketStall(assets: AssetManager, tarpMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(0.06, 0.07, 2.5, 6);
  for (const px of [-2.2, 2.2]) {
    for (const pz of [-1.2, 1.2]) {
      const post = new THREE.Mesh(postGeo, assets.materials.wood);
      post.position.set(px, 1.25, pz);
      g.add(post);
    }
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.08, 3.1), tarpMat);
  roof.position.set(0, 2.55, 0);
  roof.rotation.x = 0.09;
  roof.castShadow = true;
  g.add(roof);

  // Counter table
  const table = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.85, 1.1), assets.materials.wood);
  table.position.set(0, 0.425, 0.2);
  table.castShadow = true;
  table.receiveShadow = true;
  g.add(table);

  // Produce sacks, bowls & colorful vegetables
  const sackColors = [0xd4b079, 0xc76432, 0x5c8b43, 0xe0b548];
  const produceColors = [0xc93a2b, 0x4b7f36, 0xe38f29, 0xf2cb3c];
  for (let i = 0; i < 4; i++) {
    const sack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.52, 8),
      new THREE.MeshStandardMaterial({ color: sackColors[i], roughness: 0.92 })
    );
    sack.position.set(-1.35 + i * 0.9, 1.1, 0.15);
    g.add(sack);
    const mound = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 8, 6),
      new THREE.MeshStandardMaterial({ color: produceColors[i], roughness: 0.78 })
    );
    mound.scale.y = 0.55;
    mound.position.set(-1.35 + i * 0.9, 1.38, 0.15);
    g.add(mound);
  }
  // Wooden vendor stool behind counter
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.44, 8), assets.materials.wood);
  stool.position.set(0, 0.22, -0.78);
  g.add(stool);
  // Hanging pagne accent banner on side
  const drape = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), assets.materials.pagne);
  drape.position.set(2.22, 1.75, 0);
  drape.rotation.y = Math.PI / 2;
  g.add(drape);
  return g;
}

function makeFuelStation(assets: AssetManager): THREE.Group {
  const g = new THREE.Group();

  // Concrete apron
  const apron = new THREE.Mesh(new THREE.BoxGeometry(22, 0.12, 16), assets.materials.concrete);
  apron.position.y = 0.06;
  apron.receiveShadow = true;
  g.add(apron);

  // 4 Canopy pillars
  const pillarGeo = new THREE.BoxGeometry(0.55, 5.2, 0.55);
  for (const px of [-6.5, 6.5]) {
    for (const pz of [-3.5, 3.5]) {
      const p = new THREE.Mesh(pillarGeo, assets.materials.plasterWhite);
      p.position.set(px, 2.6, pz);
      p.castShadow = true;
      g.add(p);
    }
  }

  // Canopy roof & Benin-inspired trim
  const roof = new THREE.Mesh(new THREE.BoxGeometry(16, 0.65, 10.5), assets.materials.plasterWhite);
  roof.position.set(0, 5.4, 0);
  roof.castShadow = true;
  g.add(roof);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.35, 10.7), assets.materials.beninGreen);
  trim.position.set(0, 5.75, 0);
  g.add(trim);

  const redStripe = new THREE.Mesh(new THREE.BoxGeometry(16.24, 0.18, 10.74), assets.materials.beninRed);
  redStripe.position.set(0, 5.22, 0);
  g.add(redStripe);

  const signTex = assets.createSignTexture('STATION-SERVICE', 'Essence · Gasoil · Huile', '#1b5e3f', '#ffffff', '#fcd116');
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(9, 1.3, 0.18),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 })
  );
  sign.position.set(0, 5.5, 5.42);
  g.add(sign);

  // Fuel pump islands
  for (const px of [-3.2, 3.2]) {
    const island = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 4.6), assets.materials.curb);
    island.position.set(px, 0.2, 0);
    g.add(island);
    for (const pz of [-1.2, 1.2]) {
      const pump = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.85, 0.65), assets.materials.beninRed);
      pump.position.set(px, 1.2, pz);
      pump.castShadow = true;
      g.add(pump);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.7), assets.materials.darkMetal);
      screen.position.set(px, 1.62, pz);
      g.add(screen);
    }
  }

  // Side kiosk shop
  const kiosk = makeCommercialBuilding(
    assets,
    10,
    5.5,
    3.6,
    assets.materials.facadeWindows,
    assets.materials.plasterWhite,
    'BOUTIQUE STATION',
    'Boissons · Recharge · Snacks',
    '#145a32',
    '#e5a93b'
  );
  kiosk.position.set(0, 0, -9.2);
  g.add(kiosk);

  return g;
}

function makeFlagPole(assets: AssetManager): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 0.45, 8), assets.materials.concrete);
  base.position.y = 0.22;
  g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 8.5, 8), assets.materials.chrome);
  pole.position.y = 4.4;
  g.add(pole);

  // Benin flag (green hoist, yellow top fly, red bottom fly)
  const flag = new THREE.Group();
  flag.position.set(0.08, 7.6, 0);
  const green = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.6, 0.04), assets.materials.beninGreen);
  green.position.set(0.48, 0, 0);
  flag.add(green);
  const yellow = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.8, 0.04), assets.materials.beninYellow);
  yellow.position.set(1.68, 0.4, 0);
  flag.add(yellow);
  const red = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.8, 0.04), assets.materials.beninRed);
  red.position.set(1.68, -0.4, 0);
  flag.add(red);
  g.add(flag);
  return g;
}

export function buildKandiBuildings(assets: AssetManager, chunks: WorldChunks): AABB[] {
  const colliders: AABB[] = [];

  const placeInChunk = (x: number, z: number, rotY: number, obj: THREE.Group) => {
    obj.position.set(x, 0, z);
    obj.rotation.y = rotY;
    chunks.addToChunk(x, z, obj);
  };

  // === 1. FAMILY HOME / QUARTIER DE DÉPART (-36, -34) ===
  const homeHouse = makeHouse(assets, 11, 7.5, 3.6, assets.materials.plasterWarm, assets.materials.tin, true);
  placeInChunk(-38, -36, 0, homeHouse);
  addBoxCollider(colliders, -38, -36, 11.4, 8.0, 4.5);

  // Courtyard low wall segments around family compound
  const wallMat = assets.materials.plasterTerracotta;
  const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.6, 14), wallMat);
  sideWall.position.set(-48, 0.8, -32);
  sideWall.castShadow = true;
  chunks.addToChunk(-48, -32, sideWall);
  addBoxCollider(colliders, -48, -32, 0.8, 14.2, 1.8, 'wall');

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 1.6, 0.45), wallMat);
  backWall.position.set(-36, 0.8, -46);
  backWall.castShadow = true;
  chunks.addToChunk(-36, -46, backWall);
  addBoxCollider(colliders, -36, -46, 24.2, 0.8, 1.8, 'wall');

  // Neighbor houses in starting quarter
  const nh1 = makeHouse(assets, 9.5, 7, 3.4, assets.materials.plasterOchre, assets.materials.tinRust, true);
  placeInChunk(-56, -36, Math.PI / 2, nh1);
  addBoxCollider(colliders, -56, -36, 7.5, 10, 4.2);

  const nh2 = makeHouse(assets, 10, 7, 3.5, assets.materials.plasterWhite, assets.materials.tin, false);
  placeInChunk(-38, -56, Math.PI, nh2);
  addBoxCollider(colliders, -38, -56, 10.5, 7.5, 4.2);

  // Corner shop near starting quarter & roundabout
  const cornerShop = makeCommercialBuilding(
    assets,
    10,
    7.5,
    4.2,
    assets.materials.facadeWindows,
    assets.materials.plasterOchre,
    'MAQUIS DU CARREFOUR',
    'Riz · Igname pilée · Boissons',
    '#7c3f1c',
    '#e5a93b'
  );
  placeInChunk(-21, -24, Math.PI, cornerShop);
  addBoxCollider(colliders, -21, -24, 10.6, 8.2, 5.2);

  // === 2. GRAND MARCHÉ (38, -38) ===
  const marketPlaza = new THREE.Mesh(new THREE.BoxGeometry(44, 0.09, 40), assets.materials.concrete);
  marketPlaza.position.set(38, 0.045, -38);
  marketPlaza.receiveShadow = true;
  chunks.addToChunk(38, -38, marketPlaza);

  const tarps = [
    assets.materials.tarpBlue,
    assets.materials.tarpRed,
    assets.materials.tarpGold,
    assets.materials.tarpGreen,
  ];
  let tarpIdx = 0;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const sx = 27 + col * 11;
      const sz = -27 - row * 9.5;
      const stall = makeMarketStall(assets, tarps[tarpIdx++ % tarps.length]);
      placeInChunk(sx, sz, 0, stall);
      addBoxCollider(colliders, sx, sz, 4.6, 2.2, 2.4, 'prop');
    }
  }

  // Market main hall & Epicerie shop
  const marketShop = makeCommercialBuilding(
    assets,
    12,
    8,
    4.8,
    assets.materials.facadeWindows,
    assets.materials.plasterWarm,
    'ÉPICERIE GRAND MARCHÉ',
    'Vivres · Savons · Tissus',
    '#1b5e3f',
    '#fcd116'
  );
  placeInChunk(21, -18, 0, marketShop);
  addBoxCollider(colliders, 21, -18, 12.6, 8.6, 5.8);

  const marketTailor = makeCommercialBuilding(
    assets,
    11,
    7.5,
    4.4,
    assets.materials.facadeWindows,
    assets.materials.plasterTerracotta,
    'ATELIER COUTURE',
    'Tenues · Pagnes · Retouches',
    '#8b3a22',
    '#e5a93b'
  );
  placeInChunk(56, -18, 0, marketTailor);
  addBoxCollider(colliders, 56, -18, 11.6, 8.2, 5.4);

  // === 3. STATION-SERVICE (-36, 36) ===
  const station = makeFuelStation(assets);
  placeInChunk(-34, 34, 0, station);
  addBoxCollider(colliders, -40.5, 30.5, 1.2, 1.2, 5.2, 'prop');
  addBoxCollider(colliders, -27.5, 30.5, 1.2, 1.2, 5.2, 'prop');
  addBoxCollider(colliders, -34, 24.8, 10.6, 6.2, 4.4);
  addBoxCollider(colliders, -37.2, 34, 1.4, 4.4, 2.1, 'prop');
  addBoxCollider(colliders, -30.8, 34, 1.4, 4.4, 2.1, 'prop');

  // Pharmacy & electronics shop beside station
  const pharma = makeCommercialBuilding(
    assets,
    10.5,
    7.5,
    4.4,
    assets.materials.facadeWindows,
    assets.materials.plasterGreen,
    'PHARMACIE KANDI',
    'Santé · Premiers soins',
    '#145a32',
    '#a3e4d7'
  );
  placeInChunk(-54, 44, -Math.PI / 2, pharma);
  addBoxCollider(colliders, -54, 44, 8.2, 11.2, 5.4);

  // === 4. ZONE ADMINISTRATIVE (38, 38) ===
  const adminPlaza = new THREE.Mesh(new THREE.BoxGeometry(46, 0.1, 44), assets.materials.concrete);
  adminPlaza.position.set(38, 0.05, 38);
  adminPlaza.receiveShadow = true;
  chunks.addToChunk(38, 38, adminPlaza);

  const adminMain = makeCommercialBuilding(
    assets,
    22,
    11,
    8.2,
    assets.materials.facadeAdmin,
    assets.materials.plasterOchre,
    'ADMINISTRATION LOCALE',
    'Services publics · Kandi',
    '#1b4f35',
    '#fcd116'
  );
  placeInChunk(40, 48, Math.PI, adminMain);
  addBoxCollider(colliders, 40, 48, 22.8, 11.8, 9.2);

  const adminWing = makeCommercialBuilding(
    assets,
    14,
    9,
    5.4,
    assets.materials.facadeAdmin,
    assets.materials.plasterWarm,
    'MAISON DES SERVICES',
    'Courrier · Urbanisme',
    '#2a4d69',
    '#e5a93b'
  );
  placeInChunk(24, 26, Math.PI / 2, adminWing);
  addBoxCollider(colliders, 24, 26, 9.8, 14.8, 6.2);

  const flagPole = makeFlagPole(assets);
  placeInChunk(40, 34, 0, flagPole);
  addBoxCollider(colliders, 40, 34, 1.5, 1.5, 8.5, 'prop');

  // === 5. CENTRE DE SANTÉ (-108, 38) ===
  const clinicYard = new THREE.Mesh(new THREE.BoxGeometry(38, 0.08, 34), assets.materials.concrete);
  clinicYard.position.set(-108, 0.04, 38);
  clinicYard.receiveShadow = true;
  chunks.addToChunk(-108, 38, clinicYard);

  const clinic = makeCommercialBuilding(
    assets,
    19,
    10,
    5.4,
    assets.materials.facadeWindows,
    assets.materials.plasterWhite,
    'CENTRE DE SANTÉ',
    'Soins · Maternité · Urgences',
    '#1b5e3f',
    '#e8112d'
  );
  placeInChunk(-110, 46, Math.PI, clinic);
  addBoxCollider(colliders, -110, 46, 19.6, 10.6, 6.4);

  // === 6. ÉCOLE PRIMAIRE (108, -38) ===
  const schoolBlock1 = makeHouse(assets, 22, 8.5, 3.8, assets.materials.plasterOchre, assets.materials.tin, true);
  placeInChunk(108, -48, 0, schoolBlock1);
  addBoxCollider(colliders, 108, -48, 22.5, 9.2, 4.8);

  const schoolBlock2 = makeHouse(assets, 18, 8, 3.8, assets.materials.plasterWarm, assets.materials.tinRust, true);
  placeInChunk(118, -26, -Math.PI / 2, schoolBlock2);
  addBoxCollider(colliders, 118, -26, 8.6, 18.6, 4.8);

  const schoolFlag = makeFlagPole(assets);
  placeInChunk(98, -30, 0, schoolFlag);
  addBoxCollider(colliders, 98, -30, 1.5, 1.5, 8.5, 'prop');

  // === 7. GARE ROUTIÈRE & GARAGE (-108, -38) ===
  const garePad = new THREE.Mesh(new THREE.BoxGeometry(42, 0.08, 40), assets.materials.concrete);
  garePad.position.set(-108, 0.04, -38);
  garePad.receiveShadow = true;
  chunks.addToChunk(-108, -38, garePad);

  const garage = makeCommercialBuilding(
    assets,
    15,
    9,
    4.8,
    assets.materials.facadeWindows,
    assets.materials.plasterWarm,
    'GARAGE ALIBORI',
    'Motos · Voitures · Réparation',
    '#2a2f36',
    '#e5a93b'
  );
  placeInChunk(-108, -20, Math.PI, garage);
  addBoxCollider(colliders, -108, -20, 15.6, 9.6, 5.6);

  const gareHall = makeCommercialBuilding(
    assets,
    18,
    8,
    4.4,
    assets.materials.facadeWindows,
    assets.materials.plasterOchre,
    'GARE ROUTIÈRE',
    'Départs · Parakou · Malanville',
    '#5c3b20',
    '#fcd116'
  );
  placeInChunk(-112, -52, 0, gareHall);
  addBoxCollider(colliders, -112, -52, 18.6, 8.6, 5.4);

  // === 8. RESIDENTIAL COMPOUNDS & OUTER QUARTERS ===
  const wallMats = [
    assets.materials.plasterWarm,
    assets.materials.plasterOchre,
    assets.materials.plasterWhite,
    assets.materials.plasterTerracotta,
    assets.materials.plasterGreen,
  ];
  const roofMats = [assets.materials.tin, assets.materials.tinRust];

  const residentialPlots: Array<[number, number, number, number, number]> = [
    // [x, z, w, d, rotY]
    // South Residential (-36, -108) & (36, -108)
    [-28, -98, 10, 7.5, 0],
    [-48, -100, 9.5, 7, 0],
    [-34, -120, 11, 7.5, Math.PI],
    [-54, -122, 9, 6.8, Math.PI / 2],
    [26, -98, 10.5, 7.5, 0],
    [48, -102, 9.5, 7.2, Math.PI],
    [34, -120, 10, 7, 0],
    [54, -120, 9.5, 7, -Math.PI / 2],
    // North Residential (-36, 108) & (36, 108)
    [-28, 98, 10.5, 7.5, Math.PI],
    [-50, 102, 9.5, 7, 0],
    [-34, 120, 10, 7.5, Math.PI],
    [-56, 122, 9, 7, Math.PI / 2],
    [28, 98, 10, 7.5, Math.PI],
    [48, 100, 11, 7.5, 0],
    [32, 122, 9.5, 7, 0],
    [56, 120, 9.5, 7.2, -Math.PI / 2],
    // East Residential (108, 38)
    [98, 28, 10, 7.5, 0],
    [120, 30, 9.5, 7, -Math.PI / 2],
    [100, 50, 11, 7.5, Math.PI],
    [122, 54, 9.5, 7.2, 0],
    // Peripheral village outskirts
    [106, 98, 10, 7, 0],
    [124, 112, 9.5, 7, Math.PI / 2],
    [-106, 98, 10.5, 7.5, 0],
    [-124, 112, 9.5, 7, Math.PI],
    [106, -98, 10, 7.5, Math.PI],
    [124, -112, 9, 7, -Math.PI / 2],
    [-106, -98, 10.5, 7.5, 0],
    [-124, -114, 9.5, 7, Math.PI],
  ];

  residentialPlots.forEach(([x, z, w, d, rot], idx) => {
    const h = 3.2 + (idx % 3) * 0.45;
    const house = makeHouse(
      assets,
      w,
      d,
      h,
      wallMats[idx % wallMats.length],
      roofMats[idx % roofMats.length],
      idx % 2 === 0
    );
    placeInChunk(x, z, rot, house);
    const isRot90 = Math.abs(Math.sin(rot)) > 0.7;
    addBoxCollider(colliders, x, z, isRot90 ? d + 0.6 : w + 0.6, isRot90 ? w + 0.6 : d + 0.6, h + 1);
  });

  // === 9. RNIE 2 Corridor roadside kiosks & shops ===
  const corridorShops: Array<[number, number, number, string, string, string]> = [
    [19, 18, Math.PI, 'TÉLÉCOM & TRANSFERT', 'Dépôt · Retrait · Crédit', '#1b4f72'],
    [-20, 56, 0, 'VULCANISATEUR', 'Pneus · Moto · Auto', '#3e3a36'],
    [19, -58, -Math.PI / 2, 'BOULANGERIE DU NORD', 'Pain frais · Café', '#7b4b2a'],
    [-19, -56, Math.PI / 2, 'QUINCALLERIE ALIBORI', 'Outils · Peinture · Fer', '#2e4053'],
  ];
  corridorShops.forEach(([x, z, rot, title, sub, bg], i) => {
    const b = makeCommercialBuilding(
      assets,
      9.2,
      6.8,
      4.1,
      assets.materials.facadeWindows,
      wallMats[i % wallMats.length],
      title,
      sub,
      bg,
      '#e5a93b'
    );
    placeInChunk(x, z, rot, b);
    const isRot90 = Math.abs(Math.sin(rot)) > 0.7;
    addBoxCollider(colliders, x, z, isRot90 ? 7.4 : 9.8, isRot90 ? 9.8 : 7.4, 5.0);
  });

  return colliders;
}
