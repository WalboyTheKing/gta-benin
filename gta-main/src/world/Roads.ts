import * as THREE from 'three';
import type { AssetManager } from '../core/AssetManager';
import { KANDI_ROADS } from './KandiData';

export interface BuiltRoads {
  group: THREE.Group;
  lampMaterials: THREE.MeshStandardMaterial[];
  lampLights: THREE.PointLight[];
}

export function buildRoads(assets: AssetManager, allowPointLights: boolean): BuiltRoads {
  const group = new THREE.Group();
  group.name = 'kandi_roads';
  const lampMaterials: THREE.MeshStandardMaterial[] = [];
  const lampLights: THREE.PointLight[] = [];

  for (const r of KANDI_ROADS) {
    const isNS = r.x1 === r.x2;
    const len = isNS ? Math.abs(r.z2 - r.z1) : Math.abs(r.x2 - r.x1);
    const cx = (r.x1 + r.x2) / 2;
    const cz = (r.z1 + r.z2) / 2;

    const roadW = isNS ? r.width : len;
    const roadD = isNS ? len : r.width;
    const geo = new THREE.PlaneGeometry(roadW, roadD);
    geo.rotateX(-Math.PI / 2);

    const mat = r.paved ? assets.materials.asphalt.clone() : assets.materials.laterite.clone();
    if (mat.map) {
      mat.map = mat.map.clone();
      mat.map.needsUpdate = true;
      if (r.paved) {
        mat.map.repeat.set(isNS ? 2 : len / 10, isNS ? len / 10 : 2);
      } else {
        mat.map.repeat.set(isNS ? 1.5 : len / 14, isNS ? len / 14 : 1.5);
      }
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, r.paved ? 0.03 : 0.02, cz);
    mesh.receiveShadow = true;
    group.add(mesh);

    if (r.paved) {
      // Sidewalks / raised dusty curbs along primary avenues
      const isMain = r.width >= 12;
      if (isMain) {
        const curbW = isNS ? 1.8 : len;
        const curbD = isNS ? len : 1.8;
        const curbGeo = new THREE.BoxGeometry(curbW, 0.14, curbD);
        const offset = r.width / 2 + 0.9;
        for (const side of [-1, 1]) {
          // Leave central gap for the roundabout
          const curb = new THREE.Mesh(curbGeo, assets.materials.concrete);
          curb.position.set(isNS ? cx + side * offset : cx, 0.05, isNS ? cz : cz + side * offset);
          curb.receiveShadow = true;
          group.add(curb);
        }
      }

      // Dashed center markings
      const dashLen = 3.5;
      const dashGap = 4.5;
      const step = dashLen + dashGap;
      const count = Math.floor(len / step);
      const dashGeo = isNS
        ? new THREE.PlaneGeometry(0.22, dashLen)
        : new THREE.PlaneGeometry(dashLen, 0.22);
      dashGeo.rotateX(-Math.PI / 2);
      const dashMat = isMain ? assets.materials.roadYellow : assets.materials.roadLine;
      const dashes = new THREE.InstancedMesh(dashGeo, dashMat, count);
      const dummy = new THREE.Object3D();
      let idx = 0;
      for (let i = 0; i < count; i++) {
        const offset = -len / 2 + step * i + dashLen;
        const dx = isNS ? cx : cx + offset;
        const dz = isNS ? cz + offset : cz;
        if (Math.hypot(dx, dz) < 16) continue;
        dummy.position.set(dx, 0.045, dz);
        dummy.updateMatrix();
        dashes.setMatrixAt(idx++, dummy.matrix);
      }
      dashes.count = idx;
      dashes.instanceMatrix.needsUpdate = true;
      dashes.computeBoundingSphere();
      group.add(dashes);
    }
  }

  // Central paved roundabout (Carrefour RNIE 2 / Avenue Centrale)
  const plazaGeo = new THREE.CylinderGeometry(16, 16.5, 0.06, 36);
  const plaza = new THREE.Mesh(plazaGeo, assets.materials.asphalt);
  plaza.position.set(0, 0.025, 0);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Roundabout white dashed ring
  const ringGeo = new THREE.RingGeometry(11.6, 12.0, 36);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMesh = new THREE.Mesh(ringGeo, assets.materials.roadLine);
  ringMesh.position.set(0, 0.06, 0);
  group.add(ringMesh);

  // Central island with curb, painted alternating blocks, lawn, and Benin tricolor pillar
  const islandCurb = new THREE.Mesh(
    new THREE.CylinderGeometry(6.8, 7.1, 0.36, 24),
    assets.materials.curb
  );
  islandCurb.position.set(0, 0.18, 0);
  islandCurb.receiveShadow = true;
  group.add(islandCurb);

  // Red & white painted roundabout curb segments
  const segGeo = new THREE.BoxGeometry(1.1, 0.38, 0.36);
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2;
    const seg = new THREE.Mesh(segGeo, i % 2 === 0 ? assets.materials.curbRed : assets.materials.curb);
    seg.position.set(Math.sin(ang) * 6.95, 0.19, Math.cos(ang) * 6.95);
    seg.rotation.y = ang;
    group.add(seg);
  }

  // Pedestrian zebra crosswalks on the 4 approaches to the central roundabout
  const stripeGeo = new THREE.PlaneGeometry(0.62, 2.8);
  stripeGeo.rotateX(-Math.PI / 2);
  for (const dir of [0, 1, 2, 3]) {
    const cw = new THREE.Group();
    const isNS = dir % 2 === 0;
    const sign = dir < 2 ? 1 : -1;
    cw.position.set(isNS ? 0 : sign * 19.5, 0.052, isNS ? sign * 19.5 : 0);
    if (!isNS) cw.rotation.y = Math.PI / 2;
    for (let s = -4.2; s <= 4.2; s += 1.4) {
      const st = new THREE.Mesh(stripeGeo, assets.materials.roadLine);
      st.position.x = s;
      cw.add(st);
    }
    group.add(cw);
  }

  const islandLawn = new THREE.Mesh(
    new THREE.CylinderGeometry(6.2, 6.2, 0.38, 24),
    assets.materials.savanna
  );
  islandLawn.position.set(0, 0.19, 0);
  islandLawn.receiveShadow = true;
  group.add(islandLawn);

  // Simple authentic Benin civic roundabout obelisk/arch with flag colors
  const basePedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.7, 0.8, 8),
    assets.materials.paving
  );
  basePedestal.position.set(0, 0.72, 0);
  basePedestal.castShadow = true;
  basePedestal.receiveShadow = true;
  group.add(basePedestal);

  const pillarGreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 3.6, 0.95),
    assets.materials.beninGreen
  );
  pillarGreen.position.set(-0.62, 2.8, 0);
  pillarGreen.castShadow = true;
  group.add(pillarGreen);

  const pillarYellow = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 4.4, 0.95),
    assets.materials.beninYellow
  );
  pillarYellow.position.set(0, 3.2, 0);
  pillarYellow.castShadow = true;
  group.add(pillarYellow);

  const pillarRed = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 3.2, 0.95),
    assets.materials.beninRed
  );
  pillarRed.position.set(0.62, 2.6, 0);
  pillarRed.castShadow = true;
  group.add(pillarRed);

  // Directional road sign near the roundabout
  const signPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 3.4, 8),
    assets.materials.darkMetal
  );
  signPost.position.set(10.5, 1.7, 10.5);
  group.add(signPost);

  const signTex = assets.createSignTexture(
    'KANDI — RNIE 2',
    'N: Malanville  ·  S: Gogounou',
    '#145a32',
    '#ffffff',
    '#fcd116'
  );
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.05, 0.14),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4, metalness: 0.1 })
  );
  signBoard.position.set(10.5, 3.1, 10.5);
  signBoard.rotation.y = Math.PI * 0.75;
  group.add(signBoard);

  // Solar streetlamps along RNIE 2 and Avenue Centrale (iconic modern Northern Benin detail)
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 6.2, 8);
  const armGeo = new THREE.BoxGeometry(1.5, 0.1, 0.12);
  const headGeo = new THREE.BoxGeometry(0.65, 0.18, 0.36);
  const solarGeo = new THREE.BoxGeometry(0.95, 0.06, 0.62);
  const sharedLampMat = assets.materials.lampGlow.clone();
  lampMaterials.push(sharedLampMat);

  const lampCoords: Array<{ x: number; z: number; rot: number }> = [];
  for (let z = -120; z <= 120; z += 30) {
    if (Math.abs(z) < 20) continue;
    lampCoords.push({ x: 8.6, z, rot: Math.PI });
    lampCoords.push({ x: -8.6, z, rot: 0 });
  }
  for (let x = -120; x <= 120; x += 30) {
    if (Math.abs(x) < 20) continue;
    lampCoords.push({ x, z: 7.8, rot: -Math.PI / 2 });
  }

  for (let i = 0; i < lampCoords.length; i++) {
    const lc = lampCoords[i];
    const lamp = new THREE.Group();
    lamp.position.set(lc.x, 0, lc.z);
    lamp.rotation.y = lc.rot;

    const pole = new THREE.Mesh(poleGeo, assets.materials.darkMetal);
    pole.position.y = 3.1;
    lamp.add(pole);

    const arm = new THREE.Mesh(armGeo, assets.materials.darkMetal);
    arm.position.set(0.7, 6.1, 0);
    lamp.add(arm);

    const head = new THREE.Mesh(headGeo, sharedLampMat);
    head.position.set(1.25, 6.0, 0);
    lamp.add(head);

    const panel = new THREE.Mesh(solarGeo, assets.materials.solarPanel);
    panel.position.set(0.15, 6.38, 0);
    panel.rotation.x = 0.22;
    lamp.add(panel);

    group.add(lamp);

    if (allowPointLights && Math.abs(lc.z) === 30 && lc.x === 8.6) {
      const pl = new THREE.PointLight(0xffcb74, 0, 26, 1.8);
      pl.position.set(lc.x, 5.6, lc.z);
      group.add(pl);
      lampLights.push(pl);
    }
  }

  return { group, lampMaterials, lampLights };
}
