import * as THREE from 'three';
import type { AABB } from '../types';
import type { AssetManager } from '../core/AssetManager';
import type { WorldChunks } from './WorldChunks';

function makeRoadSignTexture(line1: string, line2: string, bg = '#1b5e3f', fg = '#f4f1ea'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
  ctx.fillStyle = fg;
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(line1, c.width / 2, 86);
  ctx.fillStyle = '#fcd116';
  ctx.font = '600 28px sans-serif';
  ctx.fillText(line2, c.width / 2, 138);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the Phase 3 RNIE 2 North Expansion Corridor leaving Kandi toward
 * the real Alibori locality of Angaradébou (direction Guéné & Malanville).
 */
export function buildNorthCorridor(assets: AssetManager, chunks: WorldChunks): AABB[] {
  const colliders: AABB[] = [];

  const addChunked = (obj: THREE.Object3D, x: number, z: number) => {
    chunks.addToChunk(x, z, obj);
  };

  // Agricultural savanna earth bands (cotton & millet fields beside RNIE 2)
  const fieldMatA = new THREE.MeshStandardMaterial({ color: 0x8d8f4f, roughness: 0.96 });
  const fieldMatB = new THREE.MeshStandardMaterial({ color: 0x9b7e49, roughness: 0.97 });
  for (let i = 0; i < 6; i++) {
    const z = 225 + i * 32;
    const fL = new THREE.Mesh(new THREE.PlaneGeometry(34, 24), i % 2 === 0 ? fieldMatA : fieldMatB);
    fL.rotation.x = -Math.PI / 2;
    fL.position.set(-28, 0.015, z);
    fL.receiveShadow = true;
    addChunked(fL, -28, z);

    const fR = new THREE.Mesh(new THREE.PlaneGeometry(34, 24), i % 2 === 0 ? fieldMatB : fieldMatA);
    fR.rotation.x = -Math.PI / 2;
    fR.position.set(28, 0.015, z);
    fR.receiveShadow = true;
    addChunked(fR, 28, z);
  }

  // Laterite apron for Village d'Angaradébou
  const villageApron = new THREE.Mesh(new THREE.PlaneGeometry(106, 98), assets.materials.laterite);
  villageApron.rotation.x = -Math.PI / 2;
  villageApron.position.set(0, 0.01, 382);
  villageApron.receiveShadow = true;
  addChunked(villageApron, 0, 382);

  // Direction road signs (Kandi exit + Angaradébou entry + Malanville continuation)
  const signs: Array<{ x: number; z: number; rot: number; t1: string; t2: string }> = [
    { x: 9.2, z: 185, rot: Math.PI, t1: 'ANGARADÉBOU ↑', t2: 'RNIE 2 · Malanville (108 km)' },
    { x: 9.4, z: 334, rot: Math.PI, t1: 'ANGARADÉBOU', t2: 'Commune de Kandi · Alibori' },
    { x: -9.4, z: 422, rot: 0, t1: 'KANDI ← 18 km', t2: 'Centre-ville · RNIE 2' },
    { x: 9.4, z: 432, rot: Math.PI, t1: 'GUÉNÉ · MALANVILLE', t2: 'Prochaine étape RNIE 2' },
  ];
  for (const s of signs) {
    const g = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.6, 8), assets.materials.darkMetal);
    p1.position.set(-1.3, 1.8, 0);
    const p2 = p1.clone();
    p2.position.set(1.3, 1.8, 0);
    const tex = makeRoadSignTexture(s.t1, s.t2);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 1.35, 0.14),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 })
    );
    board.position.set(0, 3.15, 0);
    board.castShadow = true;
    g.add(p1, p2, board);
    g.position.set(s.x, 0, s.z);
    g.rotation.y = s.rot;
    addChunked(g, s.x, s.z);
  }

  // Kilometer bollards along RNIE 2 north
  for (let z = 200; z <= 420; z += 40) {
    for (const sx of [-8.2, 8.2]) {
      const bollard = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.9, 0.22),
        assets.materials.plasterWhite
      );
      bollard.position.set(sx, 0.45, z);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.24), assets.materials.curbRed);
      cap.position.set(sx, 0.85, z);
      addChunked(bollard, sx, z);
      addChunked(cap, sx, z);
    }
  }

  // Village d'Angaradébou buildings (authentic Northern Benin banco/plaster + tin roofs)
  const houses: Array<{ x: number; z: number; w: number; d: number; h: number; mat: THREE.Material; rot?: number }> = [
    { x: -24, z: 356, w: 9.5, d: 6.5, h: 3.6, mat: assets.materials.plasterWarm },
    { x: -26, z: 392, w: 10.5, d: 7.0, h: 3.8, mat: assets.materials.plasterOchre },
    { x: -40, z: 374, w: 7.5, d: 6.0, h: 3.4, mat: assets.materials.plasterWarm },
    { x: 24, z: 356, w: 10.0, d: 6.6, h: 3.7, mat: assets.materials.plasterOchre },
    { x: 22, z: 394, w: 11.2, d: 7.2, h: 4.1, mat: assets.materials.plasterWhite },
    { x: 40, z: 378, w: 7.8, d: 6.2, h: 3.5, mat: assets.materials.plasterWarm },
    // Roadside intermediate hamlet near z = 278
    { x: -22, z: 278, w: 7.2, d: 5.5, h: 3.2, mat: assets.materials.plasterWarm },
    { x: 22, z: 294, w: 7.6, d: 5.8, h: 3.3, mat: assets.materials.plasterOchre },
  ];

  for (const h of houses) {
    const g = new THREE.Group();
    const walls = new THREE.Mesh(new THREE.BoxGeometry(h.w, h.h, h.d), h.mat);
    walls.position.y = h.h / 2;
    walls.castShadow = true;
    walls.receiveShadow = true;
    g.add(walls);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(h.w + 1.0, 0.22, h.d + 1.0), assets.materials.tinRoof);
    roof.position.y = h.h + 0.16;
    roof.rotation.z = 0.05;
    roof.castShadow = true;
    g.add(roof);

    // Door & wooden shuttered windows
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.12), assets.materials.wood);
    door.position.set(0, 1.05, h.x < 0 ? h.d / 2 + 0.03 : -h.d / 2 - 0.03);
    g.add(door);

    g.position.set(h.x, 0, h.z);
    if (h.rot) g.rotation.y = h.rot;
    addChunked(g, h.x, h.z);

    colliders.push({
      minX: h.x - h.w / 2 - 0.2,
      maxX: h.x + h.w / 2 + 0.2,
      minZ: h.z - h.d / 2 - 0.2,
      maxZ: h.z + h.d / 2 + 0.2,
      height: h.h,
      kind: 'building',
    });
  }

  // Relais d'Angaradébou shaded canopy & grain stalls (east side z=376)
  const canopy = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.22, 6.2), assets.materials.pagne);
  top.position.y = 3.1;
  top.castShadow = true;
  canopy.add(top);
  for (const px of [-3.8, 3.8]) {
    for (const pz of [-2.7, 2.7]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.1, 6), assets.materials.wood);
      post.position.set(px, 1.55, pz);
      canopy.add(post);
    }
  }
  const stall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.9, 1.2), assets.materials.wood);
  stall.position.set(0, 0.45, -1.6);
  canopy.add(stall);
  // Rice/onion sacks
  for (let i = 0; i < 4; i++) {
    const sack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.36, 0.65, 8),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xd8be94 : 0xc07a4b, roughness: 0.94 })
    );
    sack.position.set(-2.0 + i * 1.1, 0.325, 0.3);
    canopy.add(sack);
  }
  canopy.position.set(18, 0, 376);
  addChunked(canopy, 18, 376);

  // Water tower / solar borehole tank in village square (west side)
  const tower = new THREE.Group();
  for (const lx of [-0.9, 0.9]) {
    for (const lz of [-0.9, 0.9]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 4.6, 6), assets.materials.darkMetal);
      leg.position.set(lx, 2.3, lz);
      tower.add(leg);
    }
  }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.9, 12), assets.materials.beninGreen);
  tank.position.y = 5.4;
  tank.castShadow = true;
  tower.add(tank);
  tower.position.set(-16, 0, 374);
  addChunked(tower, -16, 374);
  colliders.push({ minX: -17.6, maxX: -14.4, minZ: 372.4, maxZ: 375.6, height: 6.4, kind: 'prop' });

  // Natural savanna trees (shea/baobab silhouettes) lining the RNIE 2 corridor
  const trunkMat = assets.materials.wood;
  const leafMatA = new THREE.MeshStandardMaterial({ color: 0x3b6332, roughness: 0.92 });
  const leafMatB = new THREE.MeshStandardMaterial({ color: 0x4c7036, roughness: 0.93 });
  const treeCoords: Array<[number, number, boolean]> = [
    [-16, 205, false], [16, 218, true], [-18, 245, true], [18, 255, false],
    [-15, 312, false], [17, 318, true], [-34, 336, true], [34, 342, false],
    [-36, 412, false], [35, 418, true], [-18, 434, false], [19, 438, false],
    [-42, 232, true], [41, 268, true], [-40, 298, false], [42, 310, false],
  ];
  for (const [tx, tz, big] of treeCoords) {
    const t = new THREE.Group();
    const h = big ? 4.8 : 3.4;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(big ? 0.55 : 0.24, big ? 0.8 : 0.34, h, 8), trunkMat);
    tr.position.y = h / 2;
    tr.castShadow = true;
    t.add(tr);
    const canopyMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(big ? 3.2 : 2.3, 1),
      big ? leafMatB : leafMatA
    );
    canopyMesh.scale.y = big ? 0.62 : 0.72;
    canopyMesh.position.y = h + (big ? 1.1 : 0.8);
    canopyMesh.castShadow = true;
    t.add(canopyMesh);
    t.position.set(tx, 0, tz);
    addChunked(t, tx, tz);
    colliders.push({
      minX: tx - (big ? 0.9 : 0.5),
      maxX: tx + (big ? 0.9 : 0.5),
      minZ: tz - (big ? 0.9 : 0.5),
      maxZ: tz + (big ? 0.9 : 0.5),
      height: h,
      kind: 'tree',
    });
  }

  // === Phase 4: Extension RNIE 2 toward Guéné & Malanville (z = 445..555) ===
  const gueneApron = new THREE.Mesh(new THREE.PlaneGeometry(76, 68), assets.materials.laterite);
  gueneApron.rotation.x = -Math.PI / 2;
  gueneApron.position.set(0, 0.01, 520);
  gueneApron.receiveShadow = true;
  addChunked(gueneApron, 0, 520);

  // Kilometer bollards continuing north
  for (let z = 460; z <= 540; z += 40) {
    for (const sx of [-8.2, 8.2]) {
      const bollard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.9, 0.22), assets.materials.plasterWhite);
      bollard.position.set(sx, 0.45, z);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.24), assets.materials.curbRed);
      cap.position.set(sx, 0.85, z);
      addChunked(bollard, sx, z);
      addChunked(cap, sx, z);
    }
  }

  // Guéné milestone & Malanville continuation road signs
  const extSigns: Array<{ x: number; z: number; rot: number; t1: string; t2: string }> = [
    { x: 9.4, z: 506, rot: Math.PI, t1: 'BORNE DE GUÉNÉ', t2: 'GUÉNÉ 50 km · MALANVILLE 90 km' },
    { x: -9.4, z: 544, rot: 0, t1: 'ANGARADÉBOU ←', t2: 'Retour Kandi · RNIE 2' },
  ];
  for (const s of extSigns) {
    const g = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.6, 8), assets.materials.darkMetal);
    p1.position.set(-1.3, 1.8, 0);
    const p2 = p1.clone();
    p2.position.set(1.3, 1.8, 0);
    const tex = makeRoadSignTexture(s.t1, s.t2);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 1.35, 0.14),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 })
    );
    board.position.set(0, 3.15, 0);
    board.castShadow = true;
    g.add(p1, p2, board);
    g.position.set(s.x, 0, s.z);
    g.rotation.y = s.rot;
    addChunked(g, s.x, s.z);
  }

  // Shaded transit rest shelter & stacked cotton sacks (east side z=520)
  const restShelter = new THREE.Group();
  const rRoof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.24, 5.4), assets.materials.tinRoof);
  rRoof.position.y = 3.2;
  rRoof.castShadow = true;
  restShelter.add(rRoof);
  for (const px of [-4.0, 4.0]) {
    for (const pz of [-2.2, 2.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.2, 6), assets.materials.wood);
      post.position.set(px, 1.6, pz);
      restShelter.add(post);
    }
  }
  const restBench = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.48, 0.72), assets.materials.wood);
  restBench.position.set(0, 0.24, 0);
  restShelter.add(restBench);
  for (let i = 0; i < 4; i++) {
    const cottonSack = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.72, 0.78),
      new THREE.MeshStandardMaterial({ color: 0xeae4d6, roughness: 0.94 })
    );
    cottonSack.position.set(-2.2 + i * 1.45, 0.36, -1.65);
    cottonSack.castShadow = true;
    restShelter.add(cottonSack);
  }
  restShelter.position.set(17, 0, 520);
  addChunked(restShelter, 17, 520);

  // Savanna trees extending along corridor to Guéné
  const extTrees: Array<[number, number, boolean]> = [
    [-20, 466, true], [20, 478, false], [-24, 512, false], [28, 534, true],
    [-18, 548, true], [18, 552, false],
  ];
  for (const [tx, tz, big] of extTrees) {
    const t = new THREE.Group();
    const h = big ? 4.8 : 3.4;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(big ? 0.55 : 0.24, big ? 0.8 : 0.34, h, 8), trunkMat);
    tr.position.y = h / 2;
    tr.castShadow = true;
    t.add(tr);
    const canopyMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(big ? 3.2 : 2.3, 1),
      big ? leafMatB : leafMatA
    );
    canopyMesh.scale.y = big ? 0.62 : 0.72;
    canopyMesh.position.y = h + (big ? 1.1 : 0.8);
    canopyMesh.castShadow = true;
    t.add(canopyMesh);
    t.position.set(tx, 0, tz);
    addChunked(t, tx, tz);
    colliders.push({
      minX: tx - (big ? 0.9 : 0.5),
      maxX: tx + (big ? 0.9 : 0.5),
      minZ: tz - (big ? 0.9 : 0.5),
      maxZ: tz + (big ? 0.9 : 0.5),
      height: h,
      kind: 'tree',
    });
  }

  return colliders;
}
