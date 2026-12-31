import * as THREE from 'three';
import type { VehicleType } from '../types';
import type { AssetManager } from '../core/AssetManager';

export interface VehicleSpec {
  type: VehicleType;
  name: string;
  maxSpeed: number;     // m/s
  accel: number;        // m/s^2
  brake: number;        // m/s^2
  turnRate: number;     // rad/s
  radius: number;       // collision circle radius
  price: number;
  seatOffset: THREE.Vector3;
  length: number;
  width: number;
}

export const VEHICLE_SPECS: Record<VehicleType, VehicleSpec> = {
  moto: {
    type: 'moto',
    name: 'Moto (Zémidjan)',
    maxSpeed: 21,
    accel: 12.5,
    brake: 18,
    turnRate: 2.8,
    radius: 1.05,
    price: 45000,
    seatOffset: new THREE.Vector3(0, 0.85, -0.05),
    length: 2.0,
    width: 0.72,
  },
  taxi: {
    type: 'taxi',
    name: 'Taxi de Kandi',
    maxSpeed: 24,
    accel: 9.8,
    brake: 16,
    turnRate: 2.1,
    radius: 1.95,
    price: 120000,
    seatOffset: new THREE.Vector3(-0.35, 0.9, 0.1),
    length: 4.3,
    width: 1.78,
  },
  car: {
    type: 'car',
    name: 'Voiture personnelle',
    maxSpeed: 27,
    accel: 11.2,
    brake: 18,
    turnRate: 2.25,
    radius: 1.95,
    price: 185000,
    seatOffset: new THREE.Vector3(-0.35, 0.9, 0.1),
    length: 4.4,
    width: 1.82,
  },
  pickup: {
    type: 'pickup',
    name: 'Camionnette',
    maxSpeed: 22,
    accel: 8.6,
    brake: 14.5,
    turnRate: 1.85,
    radius: 2.2,
    price: 240000,
    seatOffset: new THREE.Vector3(-0.38, 1.05, 0.4),
    length: 4.85,
    width: 1.92,
  },
  utility: {
    type: 'utility',
    name: 'Véhicule utilitaire',
    maxSpeed: 20,
    accel: 7.8,
    brake: 14,
    turnRate: 1.72,
    radius: 2.35,
    price: 290000,
    seatOffset: new THREE.Vector3(-0.4, 1.15, 0.65),
    length: 5.1,
    width: 1.98,
  },
};

export class Vehicle {
  public readonly id: string;
  public readonly spec: VehicleSpec;
  public readonly mesh: THREE.Group;
  public readonly bodyGroup: THREE.Group;
  public readonly wheels: THREE.Object3D[] = [];
  public readonly frontWheelPivots: THREE.Object3D[] = [];
  private readonly headlightMat: THREE.MeshStandardMaterial;
  private readonly taillightMat: THREE.MeshStandardMaterial;
  private readonly paintMat: THREE.MeshPhysicalMaterial;
  private readonly baseColor: THREE.Color;

  public pos = new THREE.Vector3();
  public yaw = 0;
  public speed = 0;
  public steer = 0;
  public health = 100;
  public isPlayerOwned = false;
  public isTraffic = false;

  // Suspension kinematics (Phase 2)
  public suspPitch = 0;
  public suspRoll = 0;
  public suspHeave = 0;
  public suspTimer = 0;
  public accelRate = 0;
  public onDirt = false;

  constructor(
    id: string,
    type: VehicleType,
    assets: AssetManager,
    colorHex?: number
  ) {
    this.id = id;
    this.spec = VEHICLE_SPECS[type];
    this.mesh = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.mesh.add(this.bodyGroup);

    const defaultColors: Record<VehicleType, number> = {
      moto: 0xe5a93b,
      taxi: 0xf2c12e,
      car: 0x26547c,
      pickup: 0x8f3a2e,
      utility: 0xdedbd2,
    };
    this.baseColor = new THREE.Color(colorHex ?? defaultColors[type]);
    this.paintMat = new THREE.MeshPhysicalMaterial({
      color: this.baseColor,
      roughness: 0.32,
      metalness: type === 'moto' ? 0.55 : 0.48,
      clearcoat: 0.72,
      clearcoatRoughness: 0.22,
    });

    this.headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffdf99,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    });
    this.taillightMat = new THREE.MeshStandardMaterial({
      color: 0xa11c1c,
      emissive: 0xff2b2b,
      emissiveIntensity: 0.18,
      roughness: 0.3,
    });

    // Contact shadow
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(this.spec.width * 1.45, this.spec.length * 1.2),
      new THREE.MeshBasicMaterial({
        map: assets.textures.shadowBlob,
        transparent: true,
        depthWrite: false,
        opacity: 0.6,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.045;
    this.mesh.add(shadow);

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x1e2c36,
      roughness: 0.15,
      metalness: 0.75,
    });

    if (type === 'moto') {
      this.buildMoto(assets);
    } else if (type === 'pickup') {
      this.buildPickup(assets, glassMat);
    } else if (type === 'utility') {
      this.buildUtility(assets, glassMat);
    } else {
      this.buildSedan(assets, glassMat, type === 'taxi');
    }
  }

  private addWheel(x: number, y: number, z: number, r: number, width: number, assets: AssetManager, isFront: boolean) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const wheelGroup = new THREE.Group();

    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, width, 14),
      assets.materials.rubber
    );
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wheelGroup.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.56, r * 0.56, width + 0.02, 10),
      assets.materials.chrome
    );
    rim.rotation.z = Math.PI / 2;
    wheelGroup.add(rim);

    pivot.add(wheelGroup);
    this.mesh.add(pivot);
    this.wheels.push(wheelGroup);
    if (isFront) this.frontWheelPivots.push(pivot);
  }

  private buildMoto(assets: AssetManager) {
    // Two wheels
    this.addWheel(0, 0.34, 0.72, 0.34, 0.12, assets, true);
    this.addWheel(0, 0.34, -0.72, 0.34, 0.13, assets, false);

    // Frame & engine block
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.58), assets.materials.darkMetal);
    engine.position.set(0, 0.5, -0.05);
    engine.castShadow = true;
    this.bodyGroup.add(engine);

    // Fuel tank (Zémidjan yellow/painted)
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.62), this.paintMat);
    tank.position.set(0, 0.84, 0.22);
    tank.castShadow = true;
    this.bodyGroup.add(tank);

    // Seat
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.76), assets.materials.rubber);
    seat.position.set(0, 0.82, -0.36);
    seat.castShadow = true;
    this.bodyGroup.add(seat);

    // Steering fork & handlebars
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.78, 8), assets.materials.chrome);
    fork.position.set(0, 0.76, 0.58);
    fork.rotation.x = -0.32;
    this.bodyGroup.add(fork);

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), assets.materials.darkMetal);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.09, 0.44);
    this.bodyGroup.add(bar);

    // Exhaust pipe
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.85, 8), assets.materials.chrome);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0.2, 0.4, -0.45);
    this.bodyGroup.add(exhaust);

    // Headlight & taillight
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 10), this.headlightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 0.94, 0.72);
    this.bodyGroup.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.06), this.taillightMat);
    tl.position.set(0, 0.8, -0.82);
    this.bodyGroup.add(tl);
  }

  private buildSedan(assets: AssetManager, glassMat: THREE.Material, isTaxi: boolean) {
    // 4 wheels
    this.addWheel(-0.84, 0.35, 1.28, 0.35, 0.24, assets, true);
    this.addWheel(0.84, 0.35, 1.28, 0.35, 0.24, assets, true);
    this.addWheel(-0.84, 0.35, -1.24, 0.35, 0.24, assets, false);
    this.addWheel(0.84, 0.35, -1.24, 0.35, 0.24, assets, false);

    // Lower body chassis
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.62, 4.22), this.paintMat);
    lower.position.set(0, 0.64, 0);
    lower.castShadow = true;
    lower.receiveShadow = true;
    this.bodyGroup.add(lower);

    // Cabin greenhouse
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.56, 2.08), this.paintMat);
    cabin.position.set(0, 1.2, -0.18);
    cabin.castShadow = true;
    this.bodyGroup.add(cabin);

    // Windshield & side glass band
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 1.9), glassMat);
    glass.position.set(0, 1.2, -0.18);
    this.bodyGroup.add(glass);

    // Front & rear bumpers
    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.22, 0.26), assets.materials.darkMetal);
    bumperF.position.set(0, 0.42, 2.12);
    this.bodyGroup.add(bumperF);
    const bumperR = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.22, 0.26), assets.materials.darkMetal);
    bumperR.position.set(0, 0.42, -2.12);
    this.bodyGroup.add(bumperR);

    // Lights, grille slats, license plates & side mirrors
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.2, 0.08), assets.materials.darkMetal);
    grille.position.set(0, 0.68, 2.13);
    this.bodyGroup.add(grille);
    for (const pz of [-2.18, 2.18]) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.04), assets.materials.plasterWhite);
      plate.position.set(0, 0.44, pz);
      this.bodyGroup.add(plate);
    }
    for (const sx of [-0.94, 0.94]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.12), this.paintMat);
      mirror.position.set(sx, 1.06, 0.55);
      this.bodyGroup.add(mirror);
    }
    for (const sx of [-0.58, 0.58]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), this.headlightMat);
      hl.position.set(sx, 0.72, 2.12);
      this.bodyGroup.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), this.taillightMat);
      tl.position.set(sx, 0.74, -2.12);
      this.bodyGroup.add(tl);
    }

    if (isTaxi) {
      // Green Benin taxi side stripe & roof sign
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 3.9), assets.materials.beninGreen);
      stripe.position.set(0, 0.68, 0);
      this.bodyGroup.add(stripe);

      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.28), assets.materials.plasterWhite);
      sign.position.set(0, 1.56, -0.05);
      this.bodyGroup.add(sign);
    }
  }

  private buildPickup(assets: AssetManager, glassMat: THREE.Material) {
    this.addWheel(-0.92, 0.42, 1.48, 0.42, 0.28, assets, true);
    this.addWheel(0.92, 0.42, 1.48, 0.42, 0.28, assets, true);
    this.addWheel(-0.92, 0.42, -1.42, 0.42, 0.28, assets, false);
    this.addWheel(0.92, 0.42, -1.42, 0.42, 0.28, assets, false);

    // Front chassis & hood
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.66, 4.75), this.paintMat);
    chassis.position.set(0, 0.78, 0);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    this.bodyGroup.add(chassis);

    // Cab
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.72, 1.65), this.paintMat);
    cab.position.set(0, 1.44, 0.55);
    cab.castShadow = true;
    this.bodyGroup.add(cab);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.5, 1.42), glassMat);
    glass.position.set(0, 1.44, 0.55);
    this.bodyGroup.add(glass);

    // Cargo bed dark floor
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.12, 2.2), assets.materials.darkMetal);
    bed.position.set(0, 1.12, -1.18);
    this.bodyGroup.add(bed);

    // Rollbar
    const barL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.78, 6), assets.materials.darkMetal);
    barL.position.set(-0.78, 1.46, -0.35);
    const barR = barL.clone();
    barR.position.x = 0.78;
    const barTop = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), assets.materials.darkMetal);
    barTop.rotation.z = Math.PI / 2;
    barTop.position.set(0, 1.84, -0.35);
    this.bodyGroup.add(barL, barR, barTop);

    // Front grille & license plates
    const pGrille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.08), assets.materials.darkMetal);
    pGrille.position.set(0, 0.85, 2.38);
    this.bodyGroup.add(pGrille);
    const pPlateMat = new THREE.MeshStandardMaterial({ color: 0xf0ead8, roughness: 0.55 });
    const pPlateF = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.04), pPlateMat);
    pPlateF.position.set(0, 0.58, 2.39);
    const pPlateR = pPlateF.clone();
    pPlateR.position.set(0, 0.62, -2.39);
    this.bodyGroup.add(pPlateF, pPlateR);

    // Side mirrors
    for (const sx of [-1.02, 1.02]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.1), assets.materials.darkMetal);
      mirror.position.set(sx, 1.24, 1.08);
      this.bodyGroup.add(mirror);
    }

    // Lights
    for (const sx of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), this.headlightMat);
      hl.position.set(sx, 0.85, 2.38);
      this.bodyGroup.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.08), this.taillightMat);
      tl.position.set(sx, 0.85, -2.38);
      this.bodyGroup.add(tl);
    }
  }

  private buildUtility(assets: AssetManager, glassMat: THREE.Material) {
    this.addWheel(-0.92, 0.4, 1.56, 0.4, 0.26, assets, true);
    this.addWheel(0.92, 0.4, 1.56, 0.4, 0.26, assets, true);
    this.addWheel(-0.92, 0.4, -1.5, 0.4, 0.26, assets, false);
    this.addWheel(0.92, 0.4, -1.5, 0.4, 0.26, assets, false);

    // Main boxy van hull
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.94, 1.72, 4.95), this.paintMat);
    hull.position.set(0, 1.28, 0);
    hull.castShadow = true;
    hull.receiveShadow = true;
    this.bodyGroup.add(hull);

    // Side accent band
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.22, 4.96), assets.materials.beninGreen);
    stripe.position.set(0, 0.88, 0);
    this.bodyGroup.add(stripe);

    // Front windshield
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.62, 0.18), glassMat);
    glass.position.set(0, 1.56, 2.42);
    this.bodyGroup.add(glass);

    // Bumpers
    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.24, 0.24), assets.materials.darkMetal);
    bumperF.position.set(0, 0.46, 2.5);
    this.bodyGroup.add(bumperF);

    // Front grille, side mirrors & license plates
    const uGrille = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.28, 0.08), assets.materials.darkMetal);
    uGrille.position.set(0, 0.78, 2.49);
    this.bodyGroup.add(uGrille);
    const uPlateMat = new THREE.MeshStandardMaterial({ color: 0xf0ead8, roughness: 0.55 });
    const uPlateF = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.04), uPlateMat);
    uPlateF.position.set(0, 0.46, 2.63);
    const uPlateR = uPlateF.clone();
    uPlateR.position.set(0, 0.58, -2.49);
    this.bodyGroup.add(uPlateF, uPlateR);
    for (const sx of [-1.06, 1.06]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.08), assets.materials.darkMetal);
      mirror.position.set(sx, 1.48, 2.15);
      this.bodyGroup.add(mirror);
    }

    for (const sx of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), this.headlightMat);
      hl.position.set(sx, 0.78, 2.49);
      this.bodyGroup.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.08), this.taillightMat);
      tl.position.set(sx, 0.82, -2.49);
      this.bodyGroup.add(tl);
    }
  }

  public setLights(nightIntensity: number, braking: boolean): void {
    this.headlightMat.emissiveIntensity = 0.15 + nightIntensity * 2.4;
    this.taillightMat.emissiveIntensity = braking ? 2.6 : 0.18 + nightIntensity * 1.1;
  }

  public applyDamage(amount: number): void {
    this.health = Math.max(15, this.health - amount);
    const dmgFactor = 1 - this.health / 100;
    // Slight darkened tint & subtle lean indicating visual wear
    const darkened = this.baseColor.clone().multiplyScalar(1 - dmgFactor * 0.32);
    this.paintMat.color.copy(darkened);
    this.paintMat.roughness = 0.32 + dmgFactor * 0.48;
  }

  public repair(): void {
    this.health = 100;
    this.paintMat.color.copy(this.baseColor);
    this.paintMat.roughness = 0.32;
    this.bodyGroup.rotation.z = 0;
  }

  public syncTransform(dt: number): void {
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.yaw;

    // Wheel spin & steering visual feedback
    const wheelDelta = (this.speed / 0.38) * dt;
    for (const w of this.wheels) {
      w.rotation.x += wheelDelta;
    }
    for (const p of this.frontWheelPivots) {
      p.rotation.y = this.steer * 0.42;
    }

    // Spring-damper suspension: accel squat, brake dive, cornering roll, dirt heave
    this.suspTimer += dt * (4 + Math.abs(this.speed) * 0.65);
    const targetPitch = THREE.MathUtils.clamp(-this.accelRate * 0.0085, -0.07, 0.07);
    this.suspPitch = THREE.MathUtils.damp(this.suspPitch, targetPitch, 7.5, dt);
    this.bodyGroup.rotation.x = this.suspPitch;

    const bumpAmp = this.onDirt ? Math.min(0.055, Math.abs(this.speed) * 0.0038) : Math.min(0.014, Math.abs(this.speed) * 0.001);
    const targetHeave = Math.sin(this.suspTimer * 1.9) * bumpAmp;
    this.suspHeave = THREE.MathUtils.damp(this.suspHeave, targetHeave, 12, dt);
    this.bodyGroup.position.y = this.suspHeave;

    // Subtle body roll / motorcycle lean
    if (this.spec.type === 'moto') {
      const targetLean = -this.steer * Math.min(1, Math.abs(this.speed) / 8) * 0.38;
      this.suspRoll = THREE.MathUtils.damp(this.suspRoll, targetLean, 9.5, dt);
    } else {
      const targetRoll = this.steer * Math.min(1, Math.abs(this.speed) / 13) * 0.095;
      this.suspRoll = THREE.MathUtils.damp(this.suspRoll, targetRoll, 7.2, dt);
    }
    this.bodyGroup.rotation.z = this.suspRoll;
  }
}
