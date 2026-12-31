import * as THREE from 'three';
import type { OutfitId } from '../types';
import type { AssetManager } from '../core/AssetManager';

export interface CharacterLimbs {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  torsoMesh: THREE.Mesh;
  leftLegMesh: THREE.Mesh;
  rightLegMesh: THREE.Mesh;
  leftArmMesh: THREE.Mesh;
  rightArmMesh: THREE.Mesh;
  collarMesh: THREE.Mesh;
  hatMesh: THREE.Mesh;
  parcelMesh: THREE.Mesh;
}

export const OUTFIT_PALETTES: Record<
  OutfitId,
  { name: string; shirt: number; pants: number; accent: number; shoe: number; hat: boolean }
> = {
  casual: { name: 'Tenue quotidienne', shirt: 0x1e5c45, pants: 0x2f3b4a, accent: 0xe5a93b, shoe: 0x262220, hat: false },
  market: { name: 'Boubou de Kandi', shirt: 0xc27b30, pants: 0x3e2d23, accent: 0xf4ead5, shoe: 0x452b1b, hat: true },
  driver: { name: 'Veste de conducteur', shirt: 0x26323f, pants: 0x1f2226, accent: 0xd94f30, shoe: 0x1a1a1c, hat: true },
};

export function createCharacterRig(
  assets: AssetManager,
  opts: {
    shirt: number;
    pants: number;
    skin: number;
    accent: number;
    shoe: number;
    hat?: boolean;
    scale?: number;
  }
): CharacterLimbs {
  const root = new THREE.Group();
  const s = opts.scale ?? 1.0;

  // Soft contact shadow directly underneath
  const shadowMat = new THREE.MeshBasicMaterial({
    map: assets.textures.shadowBlob,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const shadowDisc = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.04;
  root.add(shadowDisc);

  const skinMat = new THREE.MeshStandardMaterial({ color: opts.skin, roughness: 0.72, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: opts.shirt, roughness: 0.85, metalness: 0.02 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: opts.pants, roughness: 0.88, metalness: 0.02 });
  const accentMat = new THREE.MeshStandardMaterial({ color: opts.accent, roughness: 0.78, metalness: 0.05 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: opts.shoe, roughness: 0.65, metalness: 0.08 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x181513, roughness: 0.92, metalness: 0.0 });

  const body = new THREE.Group();
  body.position.y = 0.92;
  root.add(body);

  // Pelvis / hip block
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.24), pantsMat);
  pelvis.position.y = -0.02;
  pelvis.castShadow = true;
  body.add(pelvis);

  // Torso (tapered chest above slightly narrower waist)
  const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.34, 0.23), shirtMat);
  torsoMesh.position.y = 0.37;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  body.add(torsoMesh);
  const waist = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.22, 0.21), shirtMat);
  waist.position.y = 0.14;
  waist.castShadow = true;
  body.add(waist);

  // Rounded shoulders connector
  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.25), shirtMat);
  shoulders.position.y = 0.51;
  shoulders.castShadow = true;
  body.add(shoulders);

  // Collar / trim accent
  const collarMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.27), accentMat);
  collarMesh.position.y = 0.56;
  body.add(collarMesh);

  // Belt with brass buckle
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.055, 0.255), shoeMat);
  belt.position.y = 0.06;
  body.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.02), accentMat);
  buckle.position.set(0, 0.06, 0.13);
  body.add(buckle);

  // Head with natural facial features
  const head = new THREE.Group();
  head.position.y = 0.64;
  body.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.08, 0.12, 8), skinMat);
  neck.position.y = 0.01;
  head.add(neck);

  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.25, 0.22), skinMat);
  cranium.position.y = 0.16;
  cranium.castShadow = true;
  head.add(cranium);

  // Subtle nose bridge & ears
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.06, 0.04), skinMat);
  nose.position.set(0, 0.15, 0.118);
  head.add(nose);
  for (const ex of [-0.115, 0.115]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.065, 0.04), skinMat);
    ear.position.set(ex, 0.16, 0);
    head.add(ear);
  }

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.232, 0.08, 0.232), hairMat);
  hair.position.set(0, 0.27, -0.01);
  head.add(hair);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.116, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), hairMat);
  crown.scale.set(1.0, 0.55, 1.0);
  crown.position.set(0, 0.295, -0.008);
  head.add(crown);

  // Eyes, eyebrows & subtle mouth contour (front +Z face)
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x151210, roughness: 0.25 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x3b2217, roughness: 0.7 });
  for (const ex of [-0.048, 0.048]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.015), eyeMat);
    eye.position.set(ex, 0.18, 0.112);
    head.add(eye);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.012, 0.014), hairMat);
    brow.position.set(ex, 0.206, 0.113);
    head.add(brow);
  }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.014, 0.012), mouthMat);
  mouth.position.set(0, 0.098, 0.112);
  head.add(mouth);

  // Optional cap / traditional northern hat or headwrap
  const hatMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.148, 0.13, 12), accentMat);
  hatMesh.position.set(0, 0.315, 0);
  hatMesh.visible = Boolean(opts.hat);
  head.add(hatMesh);

  // Arms (pivoted at shoulders, with subtle elbow cuff)
  const makeArm = (side: -1 | 1): { group: THREE.Group; sleeve: THREE.Mesh } => {
    const ag = new THREE.Group();
    ag.position.set(side * 0.28, 0.5, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.28, 0.135), shirtMat);
    sleeve.position.y = -0.14;
    sleeve.castShadow = true;
    ag.add(sleeve);
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.045, 0.14), accentMat);
    cuff.position.y = -0.265;
    ag.add(cuff);
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.26, 0.102), skinMat);
    forearm.position.y = -0.39;
    forearm.castShadow = true;
    ag.add(forearm);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.095, 0.092), skinMat);
    hand.position.y = -0.54;
    ag.add(hand);
    body.add(ag);
    return { group: ag, sleeve };
  };
  const la = makeArm(-1);
  const ra = makeArm(1);

  // Legs (pivoted at hips with thigh/shin seam + rubber sole)
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c5, roughness: 0.92 });
  const makeLeg = (side: -1 | 1): { group: THREE.Group; mesh: THREE.Mesh } => {
    const lg = new THREE.Group();
    lg.position.set(side * 0.115, -0.06, 0);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.72, 0.165), pantsMat);
    mesh.position.y = -0.36;
    mesh.castShadow = true;
    lg.add(mesh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.095, 0.27), shoeMat);
    shoe.position.set(0, -0.77, 0.045);
    shoe.castShadow = true;
    lg.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.032, 0.28), soleMat);
    sole.position.set(0, -0.826, 0.045);
    lg.add(sole);
    body.add(lg);
    return { group: lg, mesh };
  };
  const ll = makeLeg(-1);
  const rl = makeLeg(1);

  // Carried parcel prop (shown during delivery missions)
  const parcelMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.26, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xc2935e, roughness: 0.88 })
  );
  parcelMesh.position.set(0, 0.26, 0.3);
  parcelMesh.castShadow = true;
  parcelMesh.visible = false;
  body.add(parcelMesh);

  root.scale.setScalar(s);

  return {
    root,
    body,
    head,
    leftArm: la.group,
    rightArm: ra.group,
    leftLeg: ll.group,
    rightLeg: rl.group,
    torsoMesh,
    leftLegMesh: ll.mesh,
    rightLegMesh: rl.mesh,
    leftArmMesh: la.sleeve,
    rightArmMesh: ra.sleeve,
    collarMesh,
    hatMesh,
    parcelMesh,
  };
}

export class Player {
  public readonly rig: CharacterLimbs;
  public readonly mesh: THREE.Group;
  public pos = new THREE.Vector3(-26, 0, -24);
  public yaw = Math.PI * 0.25;
  public velY = 0;
  public grounded = true;
  public speed = 0;
  public health = 100;
  public stamina = 100;
  public crouching = false;
  public sprinting = false;
  public interactingTimer = 0;
  public outfit: OutfitId = 'casual';
  public readonly radius = 0.48;

  constructor(assets: AssetManager) {
    this.rig = createCharacterRig(assets, {
      shirt: OUTFIT_PALETTES.casual.shirt,
      pants: OUTFIT_PALETTES.casual.pants,
      accent: OUTFIT_PALETTES.casual.accent,
      shoe: OUTFIT_PALETTES.casual.shoe,
      skin: 0x563623,
      hat: false,
      scale: 1.0,
    });
    this.mesh = this.rig.root;
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.yaw;
  }

  public setOutfit(outfit: OutfitId): void {
    this.outfit = outfit;
    const p = OUTFIT_PALETTES[outfit];
    (this.rig.torsoMesh.material as THREE.MeshStandardMaterial).color.setHex(p.shirt);
    (this.rig.leftArmMesh.material as THREE.MeshStandardMaterial).color.setHex(p.shirt);
    (this.rig.rightArmMesh.material as THREE.MeshStandardMaterial).color.setHex(p.shirt);
    (this.rig.leftLegMesh.material as THREE.MeshStandardMaterial).color.setHex(p.pants);
    (this.rig.rightLegMesh.material as THREE.MeshStandardMaterial).color.setHex(p.pants);
    (this.rig.collarMesh.material as THREE.MeshStandardMaterial).color.setHex(p.accent);
    (this.rig.hatMesh.material as THREE.MeshStandardMaterial).color.setHex(p.accent);
    this.rig.hatMesh.visible = p.hat;
  }

  public setCarryingParcel(carrying: boolean): void {
    this.rig.parcelMesh.visible = carrying;
  }

  public syncTransform(): void {
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.yaw;
  }
}
