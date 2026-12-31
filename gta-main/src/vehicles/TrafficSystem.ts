import * as THREE from 'three';
import type { VehicleType } from '../types';
import type { AssetManager } from '../core/AssetManager';
import type { NPC } from '../ai/NPC';
import { TRAFFIC_LOOPS } from '../world/KandiData';
import { Vehicle } from './Vehicle';

interface TrafficAgent {
  vehicle: Vehicle;
  loopIndex: number;
  waypointIndex: number;
  cruiseSpeed: number;
  blockedTimer: number;
}

export class TrafficSystem {
  public readonly vehicles: Vehicle[] = [];
  private readonly agents: TrafficAgent[] = [];

  constructor(scene: THREE.Scene, assets: AssetManager) {
    const configs: Array<{ type: VehicleType; color: number; loop: number; wp: number; speed: number }> = [
      { type: 'taxi', color: 0xf2c12e, loop: 0, wp: 0, speed: 8.8 },
      { type: 'moto', color: 0xe5a93b, loop: 0, wp: 1, speed: 10.2 },
      { type: 'car', color: 0x3b6073, loop: 0, wp: 2, speed: 8.4 },
      { type: 'pickup', color: 0x7c3b2f, loop: 0, wp: 3, speed: 7.6 },
      { type: 'taxi', color: 0xf2c12e, loop: 1, wp: 0, speed: 10.6 },
      { type: 'utility', color: 0xe0ddd4, loop: 1, wp: 9, speed: 9.0 },
      { type: 'moto', color: 0xc2492d, loop: 2, wp: 0, speed: 9.8 },
      { type: 'car', color: 0x52654c, loop: 2, wp: 9, speed: 9.2 },
      { type: 'pickup', color: 0x8d5b32, loop: 3, wp: 0, speed: 11.4 },
      { type: 'taxi', color: 0xf2c12e, loop: 3, wp: 3, speed: 11.0 },
    ];

    configs.forEach((cfg, idx) => {
      const v = new Vehicle(`traffic_${idx}`, cfg.type, assets, cfg.color);
      v.isTraffic = true;
      const pts = TRAFFIC_LOOPS[cfg.loop];
      const startWp = cfg.wp % pts.length;
      const p0 = pts[startWp];
      const p1 = pts[(startWp + 1) % pts.length];
      v.pos.set(p0.x, 0, p0.z);
      v.yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);
      v.mesh.position.copy(v.pos);
      v.mesh.rotation.y = v.yaw;
      scene.add(v.mesh);
      this.vehicles.push(v);
      this.agents.push({
        vehicle: v,
        loopIndex: cfg.loop,
        waypointIndex: (startWp + 1) % pts.length,
        cruiseSpeed: cfg.speed,
        blockedTimer: 0,
      });
    });
  }

  public update(
    dt: number,
    playerX: number,
    playerZ: number,
    activeVehicle: Vehicle | null,
    isNight: boolean,
    maxAgents: number,
    npcs?: NPC[]
  ): void {
    for (let i = 0; i < this.agents.length; i++) {
      const ag = this.agents[i];
      const v = ag.vehicle;
      if (v === activeVehicle) continue;

      const distToPlayer = Math.hypot(v.pos.x - playerX, v.pos.z - playerZ);
      // Always allow north-corridor vehicles (loop 3) when player drives north
      const isCorridor = ag.loopIndex === 3;
      const visible = (i < maxAgents || (isCorridor && playerZ > 120)) && distToPlayer < 210;
      v.mesh.visible = visible;
      if (!visible) continue;

      const pts = TRAFFIC_LOOPS[ag.loopIndex];
      const target = pts[ag.waypointIndex];
      const dx = target.x - v.pos.x;
      const dz = target.z - v.pos.z;
      const d = Math.hypot(dx, dz);

      const reachDist = Math.hypot(target.x, target.z) < 24 ? 3.2 : 5.0;
      if (d < reachDist) {
        ag.waypointIndex = (ag.waypointIndex + 1) % pts.length;
      }

      const distCenter = Math.hypot(v.pos.x, v.pos.z);
      const inRoundabout = distCenter < 15.8;
      const approachingRoundabout = distCenter >= 15.8 && distCenter < 24.5;

      let speedFactor = inRoundabout ? 0.62 : 1.0;
      let blocked = false;
      let playerBlocking = false;

      // 1. Yield to player directly in front
      if (distToPlayer < 8.0 && this.isAhead(v, playerX, playerZ, 2.7)) {
        blocked = true;
        playerBlocking = true;
      }

      // 2. Yield to crossing pedestrians (especially on roundabout crosswalks)
      if (!blocked && npcs) {
        for (let k = 0; k < npcs.length; k++) {
          const npc = npcs[k];
          if (!npc.mesh.visible) continue;
          const dn = Math.hypot(npc.pos.x - v.pos.x, npc.pos.z - v.pos.z);
          if (dn < 6.4 && this.isAhead(v, npc.pos.x, npc.pos.z, 2.2)) {
            blocked = true;
            break;
          }
        }
      }

      // 3. Yield to other traffic vehicles ahead OR roundabout right-of-way
      if (!blocked) {
        for (let j = 0; j < this.agents.length; j++) {
          if (i === j) continue;
          const other = this.agents[j].vehicle;
          if (!other.mesh.visible) continue;
          const distOther = Math.hypot(other.pos.x - v.pos.x, other.pos.z - v.pos.z);
          if (distOther < 9.0 && this.isAhead(v, other.pos.x, other.pos.z, 2.5)) {
            // Smooth follow/stop without permanent deadlock
            if (distOther < 5.6) blocked = true;
            else speedFactor = Math.min(speedFactor, 0.35);
            break;
          }
          // Roundabout entry yield: vehicles already inside the ring have priority
          if (approachingRoundabout) {
            const otherCenter = Math.hypot(other.pos.x, other.pos.z);
            if (otherCenter < 15.8 && distOther < 13.5 && this.isAhead(v, other.pos.x, other.pos.z, 7.5)) {
              blocked = true;
              break;
            }
          }
        }
      }

      // 4. Deadlock recovery: if stalled by non-player traffic/ped for > 2.2s, creep smoothly forward
      if (blocked && !playerBlocking) {
        ag.blockedTimer += dt;
        if (ag.blockedTimer > 2.2) {
          blocked = false;
          speedFactor = 0.42;
          if (ag.blockedTimer > 3.6) ag.blockedTimer = 0;
        }
      } else if (!blocked) {
        ag.blockedTimer = 0;
      }

      const targetSpeed = blocked ? 0 : ag.cruiseSpeed * speedFactor;
      const prevSpeed = v.speed;
      v.speed = THREE.MathUtils.damp(v.speed, targetSpeed, blocked ? 5.2 : 3.2, dt);
      v.accelRate = (v.speed - prevSpeed) / Math.max(0.001, dt);

      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - v.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turnRate = inRoundabout ? 6.5 : 4.4;
      v.yaw += diff * Math.min(1, dt * turnRate);
      v.steer = THREE.MathUtils.clamp(-diff * 1.8, -1, 1);

      let nx = v.pos.x + Math.sin(v.yaw) * v.speed * dt;
      let nz = v.pos.z + Math.cos(v.yaw) * v.speed * dt;

      // Hard safety repulsion from the central roundabout island (r = 7.8m) so NO vehicle ever enters it
      const nextCenterDist = Math.hypot(nx, nz);
      if (nextCenterDist < 8.4) {
        const pushAng = Math.atan2(nz, nx);
        nx = Math.cos(pushAng) * 8.6;
        nz = Math.sin(pushAng) * 8.6;
      }

      v.pos.x = nx;
      v.pos.z = nz;
      v.setLights(isNight ? 1 : 0, blocked || targetSpeed < v.speed - 1.2);
      v.syncTransform(dt);
    }
  }

  private isAhead(v: Vehicle, tx: number, tz: number, halfWidth: number): boolean {
    const fx = Math.sin(v.yaw);
    const fz = Math.cos(v.yaw);
    const dx = tx - v.pos.x;
    const dz = tz - v.pos.z;
    const dot = fx * dx + fz * dz;
    return dot > 0.4 && Math.abs(fx * dz - fz * dx) < halfWidth;
  }
}
