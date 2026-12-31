import * as THREE from 'three';
import type { NPC } from './NPC';
import type { Vehicle } from '../vehicles/Vehicle';

export class PedestrianAI {
  private hornEventPos: THREE.Vector3 | null = null;
  private hornEventTimer = 0;

  public triggerHornAlert(x: number, z: number): void {
    if (!this.hornEventPos) this.hornEventPos = new THREE.Vector3(x, 0, z);
    else this.hornEventPos.set(x, 0, z);
    this.hornEventTimer = 1.4;
  }

  public updateHornTimer(dt: number): void {
    if (this.hornEventTimer > 0) {
      this.hornEventTimer -= dt;
      if (this.hornEventTimer <= 0) this.hornEventPos = null;
    }
  }

  public updateNPC(
    npc: NPC,
    dt: number,
    playerX: number,
    playerZ: number,
    time: number,
    vehicles: Vehicle[] = [],
    otherNpcs: NPC[] = []
  ): void {
    const distToPlayer = Math.hypot(npc.pos.x - playerX, npc.pos.z - playerZ);

    if (npc.markerMesh && npc.markerMesh.visible) {
      npc.markerMesh.position.y = 2.25 + Math.sin(time * 3.5) * 0.1;
      npc.markerMesh.rotation.y += dt * 1.8;
    }

    // Reaction to nearby vehicle horn (step back gently without crossing into roundabout island)
    let startled = false;
    if (this.hornEventPos && !npc.isQuestNpc) {
      const dh = Math.hypot(npc.pos.x - this.hornEventPos.x, npc.pos.z - this.hornEventPos.z);
      if (dh < 14) {
        startled = true;
        const awayX = (npc.pos.x - this.hornEventPos.x) / Math.max(0.1, dh);
        const awayZ = (npc.pos.z - this.hornEventPos.z) / Math.max(0.1, dh);
        npc.pos.x += awayX * 1.3 * dt;
        npc.pos.z += awayZ * 1.3 * dt;
        npc.yaw = Math.atan2(-awayX, -awayZ);
      }
    }

    // Check if an oncoming moving vehicle is dangerously close to NPC's front path
    let yieldingToVehicle = false;
    if (!startled && npc.patrol.length >= 2) {
      for (let i = 0; i < vehicles.length; i++) {
        const v = vehicles[i];
        if (!v.mesh.visible || Math.abs(v.speed) < 1.2) continue;
        const dv = Math.hypot(v.pos.x - npc.pos.x, v.pos.z - npc.pos.z);
        if (dv < 7.2) {
          const toNpcX = npc.pos.x - v.pos.x;
          const toNpcZ = npc.pos.z - v.pos.z;
          const vfx = Math.sin(v.yaw);
          const vfz = Math.cos(v.yaw);
          if (vfx * toNpcX + vfz * toNpcZ > 0) {
            yieldingToVehicle = true;
            break;
          }
        }
      }
    }

    let chatting = false;
    if (!startled) {
      if (distToPlayer < 4.8) {
        npc.moving = false;
        chatting = true;
        const targetYaw = Math.atan2(playerX - npc.pos.x, playerZ - npc.pos.z);
        let diff = targetYaw - npc.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        npc.yaw += diff * Math.min(1, dt * 6);
      } else if (yieldingToVehicle) {
        npc.moving = false;
      } else if (npc.patrol.length >= 2) {
        if (npc.waitTimer > 0) {
          npc.waitTimer -= dt;
          npc.moving = false;
          chatting = npc.waitTimer > 0.6;
        } else {
          const target = npc.patrol[npc.waypointIndex];
          const dx = target.x - npc.pos.x;
          const dz = target.z - npc.pos.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.65) {
            npc.waypointIndex = (npc.waypointIndex + 1) % npc.patrol.length;
            npc.waitTimer = 1.4 + Math.random() * 2.2;
            npc.moving = false;
          } else {
            npc.moving = true;
            const speed = 1.55;
            let stepX = (dx / d) * speed;
            let stepZ = (dz / d) * speed;

            // Gentle pedestrian-to-pedestrian separation so walkers don't overlap
            for (let j = 0; j < otherNpcs.length; j++) {
              const other = otherNpcs[j];
              if (other === npc || !other.mesh.visible) continue;
              const ox = npc.pos.x - other.pos.x;
              const oz = npc.pos.z - other.pos.z;
              const od = Math.hypot(ox, oz);
              if (od > 0.01 && od < 1.35) {
                stepX += (ox / od) * 0.9;
                stepZ += (oz / od) * 0.9;
              }
            }

            npc.pos.x += stepX * dt;
            npc.pos.z += stepZ * dt;
            const targetYaw = Math.atan2(dx, dz);
            let diff = targetYaw - npc.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            npc.yaw += diff * Math.min(1, dt * 5);
          }
        }
      } else {
        npc.moving = false;
      }
    }

    // Keep pedestrians safely outside central roundabout island (r = 7.6m)
    const centerD = Math.hypot(npc.pos.x, npc.pos.z);
    if (centerD < 7.8) {
      const ang = Math.atan2(npc.pos.z, npc.pos.x);
      npc.pos.x = Math.cos(ang) * 8.0;
      npc.pos.z = Math.sin(ang) * 8.0;
    }

    // Procedural animation (walk / chatting / startled wave / breathing)
    npc.animPhase += dt * (npc.moving ? 6.4 : startled ? 9.0 : 1.9);
    if (startled) {
      npc.rig.rightArm.rotation.x = -2.2;
      npc.rig.leftArm.rotation.x = -1.6;
      npc.rig.body.position.y = 0.92 + Math.abs(Math.sin(npc.animPhase)) * 0.06;
    } else if (npc.moving) {
      const swing = Math.sin(npc.animPhase) * 0.44;
      npc.rig.leftLeg.rotation.x = swing;
      npc.rig.rightLeg.rotation.x = -swing;
      npc.rig.leftArm.rotation.x = -swing * 0.75;
      npc.rig.rightArm.rotation.x = swing * 0.75;
      npc.rig.body.position.y = 0.92 + Math.abs(Math.sin(npc.animPhase)) * 0.035;
      npc.rig.head.rotation.y = Math.sin(npc.animPhase * 0.5) * 0.08;
    } else {
      if (npc.pose === 'sitting') {
        npc.rig.leftLeg.rotation.x = -Math.PI * 0.46;
        npc.rig.rightLeg.rotation.x = -Math.PI * 0.46;
        npc.rig.body.position.y = 0.62 + Math.sin(npc.animPhase) * 0.008;
        if (chatting) {
          npc.rig.rightArm.rotation.x = -0.82 + Math.sin(npc.animPhase * 1.3) * 0.16;
          npc.rig.leftArm.rotation.x = -0.58;
          npc.rig.head.rotation.x = Math.sin(npc.animPhase * 0.8) * 0.05;
        } else {
          npc.rig.leftArm.rotation.x = THREE.MathUtils.damp(npc.rig.leftArm.rotation.x, -0.55, 8, dt);
          npc.rig.rightArm.rotation.x = THREE.MathUtils.damp(npc.rig.rightArm.rotation.x, -0.55, 8, dt);
          npc.rig.head.rotation.x = Math.sin(npc.animPhase * 0.45) * 0.04;
        }
      } else {
        npc.rig.leftLeg.rotation.x = THREE.MathUtils.damp(npc.rig.leftLeg.rotation.x, 0, 8, dt);
        npc.rig.rightLeg.rotation.x = THREE.MathUtils.damp(npc.rig.rightLeg.rotation.x, 0, 8, dt);
        if (chatting) {
          npc.rig.rightArm.rotation.x = -0.65 + Math.sin(npc.animPhase * 1.4) * 0.25;
          npc.rig.leftArm.rotation.x = -0.25 + Math.cos(npc.animPhase * 1.1) * 0.14;
          npc.rig.head.rotation.x = Math.sin(npc.animPhase * 0.8) * 0.06;
        } else if (npc.pose === 'working') {
          npc.rig.rightArm.rotation.x = -0.92 + Math.sin(npc.animPhase * 2.1) * 0.24;
          npc.rig.leftArm.rotation.x = -0.78 + Math.cos(npc.animPhase * 2.1) * 0.18;
          npc.rig.head.rotation.x = 0.16 + Math.sin(npc.animPhase * 1.0) * 0.04;
        } else {
          npc.rig.leftArm.rotation.x = THREE.MathUtils.damp(npc.rig.leftArm.rotation.x, 0, 8, dt);
          npc.rig.rightArm.rotation.x = THREE.MathUtils.damp(npc.rig.rightArm.rotation.x, 0, 8, dt);
          npc.rig.head.rotation.x = 0;
        }
        npc.rig.body.position.y = 0.92 + Math.sin(npc.animPhase) * 0.013;
      }
    }

    npc.mesh.position.copy(npc.pos);
    npc.mesh.rotation.y = npc.yaw;
  }
}
