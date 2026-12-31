import * as THREE from 'three';
import type { AABB } from '../types';
import type { AssetManager } from '../core/AssetManager';
import { isOnRoad } from './KandiData';

function makeRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface BuiltVegetation {
  group: THREE.Group;
  colliders: AABB[];
}

export function buildVegetation(assets: AssetManager, buildingColliders: AABB[]): BuiltVegetation {
  const group = new THREE.Group();
  group.name = 'kandi_vegetation';
  const colliders: AABB[] = [];
  const rng = makeRng(4242);

  const isBlocked = (x: number, z: number, pad = 4.5): boolean => {
    if (isOnRoad(x, z, pad)) return true;
    // keep market & station & admin & gare plazas open
    if (x > 16 && x < 62 && z > -60 && z < -16) return true;
    if (x > -52 && x < -18 && z > 18 && z < 50) return true;
    if (x > 16 && x < 60 && z > 16 && z < 60) return true;
    if (x > -130 && x < -86 && z > -60 && z < -16) return true;
    if (x > -130 && x < -86 && z > 18 && z < 58) return true;

    for (const c of buildingColliders) {
      if (x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad) {
        return true;
      }
    }
    return false;
  };

  // Pick tree positions: urban shade trees (neem/mango) + outer savanna baobabs
  const treePositions: Array<{ x: number; z: number; scale: number; isBaobab: boolean }> = [];

  // Curated avenue & courtyard shade trees
  const curated: Array<[number, number, number, boolean]> = [
    [-22, -44, 1.05, false],
    [-46, -24, 0.95, false],
    [14, 14, 0.9, false],
    [60, 14, 1.0, false],
    [60, 56, 1.05, false],
    [-62, 16, 0.95, false],
    [-62, -16, 1.0, false],
    [90, -18, 1.1, false],
    [126, -48, 1.15, true],
    [-128, 22, 1.15, true],
    [14, -90, 0.95, false],
    [-14, 90, 0.95, false],
    [88, 92, 1.2, true],
    [-92, 90, 1.25, true],
    [92, -92, 1.18, true],
    [-90, -88, 1.2, true],
  ];
  for (const [x, z, scale, isBaobab] of curated) {
    treePositions.push({ x, z, scale, isBaobab });
  }

  // Scatter city & outskirts savanna trees
  let attempts = 0;
  while (treePositions.length < 185 && attempts < 1400) {
    attempts++;
    const dist = 24 + Math.pow(rng(), 0.72) * 310;
    const angle = rng() * Math.PI * 2;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (isBlocked(x, z, 5.2)) continue;
    let tooClose = false;
    for (const tp of treePositions) {
      if (Math.hypot(tp.x - x, tp.z - z) < (dist > 165 ? 11 : 12)) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    const isBaobab = dist > 130 && rng() > 0.72;
    treePositions.push({ x, z, scale: 0.78 + rng() * 0.55, isBaobab });
  }

  // Shade tree instanced parts (trunk + multi-lobe canopy)
  const shadeList = treePositions.filter((t) => !t.isBaobab);
  const baobabList = treePositions.filter((t) => t.isBaobab);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  // Shade trees
  if (shadeList.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.44, 3.6, 7);
    const canopyGeo = createLeafCluster(2.8, 150, 11);
    const upperGeo = createLeafCluster(2.1, 90, 29);

    const leafMat = createLeafMaterial();
    const trunks = new THREE.InstancedMesh(trunkGeo, assets.materials.bark, shadeList.length);
    const canopies = new THREE.InstancedMesh(canopyGeo, leafMat, shadeList.length);
    const uppers = new THREE.InstancedMesh(upperGeo, leafMat, shadeList.length);
    trunks.castShadow = true;
    canopies.castShadow = true;
    canopies.receiveShadow = true;

    const greens = [0x3d6332, 0x4b7035, 0x35582e, 0x567336, 0x46662f];
    shadeList.forEach((t, i) => {
      const s = t.scale;
      dummy.position.set(t.x, 1.8 * s, t.z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, 4.4 * s, t.z);
      dummy.scale.set(s * (1.05 + rng() * 0.2), s * 0.68, s * (1.0 + rng() * 0.2));
      dummy.updateMatrix();
      canopies.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x + (rng() - 0.5) * 1.1 * s, 5.4 * s, t.z + (rng() - 0.5) * 1.1 * s);
      dummy.scale.set(s * 0.9, s * 0.65, s * 0.9);
      dummy.updateMatrix();
      uppers.setMatrixAt(i, dummy.matrix);

      color.setHex(greens[Math.floor(rng() * greens.length)]);
      canopies.setColorAt(i, color);
      color.offsetHSL(0, 0, 0.04);
      uppers.setColorAt(i, color);

      if (Math.hypot(t.x, t.z) < 180) {
        colliders.push({
          minX: t.x - 0.55 * s,
          maxX: t.x + 0.55 * s,
          minZ: t.z - 0.55 * s,
          maxZ: t.z + 0.55 * s,
          height: 4.0 * s,
          kind: 'tree',
        });
      }
    });
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    uppers.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    if (uppers.instanceColor) uppers.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();
    uppers.computeBoundingSphere();
    group.add(trunks, canopies, uppers);
  }

  // Iconic Northern Benin Baobabs (thick swollen trunk + wide flat crown)
  if (baobabList.length > 0) {
    const bTrunkGeo = new THREE.CylinderGeometry(0.95, 1.45, 5.8, 9);
    const bCrownGeo = new THREE.DodecahedronGeometry(3.8, 1);
    const bTrunks = new THREE.InstancedMesh(bTrunkGeo, assets.materials.bark, baobabList.length);
    const bCrowns = new THREE.InstancedMesh(bCrownGeo, assets.materials.foliage, baobabList.length);
    bTrunks.castShadow = true;
    bCrowns.castShadow = true;

    baobabList.forEach((t, i) => {
      const s = t.scale * 1.15;
      dummy.position.set(t.x, 2.9 * s, t.z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      bTrunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, 6.2 * s, t.z);
      dummy.scale.set(s * 1.35, s * 0.48, s * 1.25);
      dummy.updateMatrix();
      bCrowns.setMatrixAt(i, dummy.matrix);

      color.setHex(i % 2 === 0 ? 0x5c6b3b : 0x4f6132);
      bCrowns.setColorAt(i, color);

      if (Math.hypot(t.x, t.z) < 185) {
        colliders.push({
          minX: t.x - 1.3 * s,
          maxX: t.x + 1.3 * s,
          minZ: t.z - 1.3 * s,
          maxZ: t.z + 1.3 * s,
          height: 5.5 * s,
          kind: 'tree',
        });
      }
    });
    bTrunks.instanceMatrix.needsUpdate = true;
    bCrowns.instanceMatrix.needsUpdate = true;
    if (bCrowns.instanceColor) bCrowns.instanceColor.needsUpdate = true;
    bTrunks.computeBoundingSphere();
    bCrowns.computeBoundingSphere();
    group.add(bTrunks, bCrowns);
  }

  // Laterite savanna rock outcrops forming a gentle natural perimeter beyond the city
  const rockCount = 56;
  const rockGeo = new THREE.DodecahedronGeometry(3.2, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, metalness: 0.02 });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rocks.receiveShadow = true;
  for (let i = 0; i < rockCount; i++) {
    const angle = (i / rockCount) * Math.PI * 2 + (rng() - 0.5) * 0.09;
    const dist = 205 + rng() * 145;
    const s = 0.8 + rng() * 2.1;
    dummy.position.set(Math.cos(angle) * dist, s * 0.7, Math.sin(angle) * dist);
    dummy.rotation.set(rng() * 0.5, rng() * Math.PI * 2, rng() * 0.5);
    dummy.scale.set(s * 1.4, s * 0.7, s * 1.1);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    color.setHex(i % 2 === 0 ? 0x8b6248 : 0x765846);
    rocks.setColorAt(i, color);
  }
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.computeBoundingSphere();
  group.add(rocks);

  // Subtle low savanna shrubs inside outskirts
  const shrubCount = 90;
  const shrubGeo = new THREE.DodecahedronGeometry(0.85, 0);
  const shrubs = new THREE.InstancedMesh(shrubGeo, assets.materials.foliage, shrubCount);
  let sIdx = 0;
  for (let i = 0; i < 260 && sIdx < shrubCount; i++) {
    const dist = 42 + rng() * 190;
    const angle = rng() * Math.PI * 2;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (isBlocked(x, z, 3.0)) continue;
    const s = 0.65 + rng() * 0.7;
    dummy.position.set(x, 0.35 * s, z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.set(s * 1.25, s * 0.65, s * 1.25);
    dummy.updateMatrix();
    shrubs.setMatrixAt(sIdx, dummy.matrix);
    color.setHex(sIdx % 2 === 0 ? 0x677a3a : 0x7b7e42);
    shrubs.setColorAt(sIdx, color);
    sIdx++;
  }
  shrubs.count = sIdx;
  shrubs.instanceMatrix.needsUpdate = true;
  if (shrubs.instanceColor) shrubs.instanceColor.needsUpdate = true;
  shrubs.computeBoundingSphere();
  group.add(shrubs);

  return { group, colliders };
}

/** Touffe de feuilles : petites cartes réparties dans une sphère aplatie. */
function createLeafCluster(radius: number, count: number, seed: number): THREE.BufferGeometry {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  const q = new THREE.Euler(), p = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  const corners = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
  for (let i = 0; i < count; i++) {
    c.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(radius * (0.45 + 0.6 * rnd()));
    c.y *= 0.72;
    q.set(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28);
    const size = radius * 0.42;
    n.copy(c).normalize();
    for (const [u, w] of corners) {
      p.set((u - 0.5) * size, (w - 0.5) * size, 0).applyEuler(q).add(c);
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      uv.push(u, w);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

function createLeafMaterial(): THREE.MeshLambertMaterial {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const ctx = cv.getContext('2d')!;
  for (let i = 0; i < 55; i++) {
    const a = i * 2.4, r = Math.sqrt(i / 55) * 52;
    const l = 170 + ((i * 37) % 85);
    ctx.fillStyle = `rgb(${l},${l},${l})`;
    ctx.beginPath();
    ctx.ellipse(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 11, 5, a * 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide });
}
