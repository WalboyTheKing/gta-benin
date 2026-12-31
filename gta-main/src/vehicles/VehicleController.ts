import type { Vehicle } from './Vehicle';
import type { Player } from '../player/Player';
import type { KandiWorld } from '../world/KandiWorld';
import type { InputState } from '../player/PlayerController';
import { VehiclePhysics } from './VehiclePhysics';

export class VehicleController {
  public activeVehicle: Vehicle | null = null;
  private readonly physics = new VehiclePhysics();

  public enter(vehicle: Vehicle, player: Player): void {
    this.activeVehicle = vehicle;
    player.mesh.visible = false;
    player.crouching = false;
    player.speed = 0;
  }

  public exit(player: Player, world: KandiWorld): Vehicle | null {
    const v = this.activeVehicle;
    if (!v) return null;
    v.speed = 0;
    v.steer = 0;
    // Place player cleanly to the left side of the vehicle
    const leftX = v.pos.x - Math.cos(v.yaw) * (v.spec.radius + 0.9);
    const leftZ = v.pos.z + Math.sin(v.yaw) * (v.spec.radius + 0.9);
    const resolved = world.resolveCircleCollision(leftX, leftZ, player.radius);
    player.pos.set(resolved.x, 0, resolved.z);
    player.yaw = v.yaw;
    player.mesh.visible = true;
    player.syncTransform();
    this.activeVehicle = null;
    return v;
  }

  public update(
    player: Player,
    world: KandiWorld,
    input: InputState,
    dt: number,
    isNight: boolean,
    onCollision: (impactSpeed: number) => void,
    upgrades: string[] = [],
    otherVehicles: Vehicle[] = []
  ): { distMoved: number; kickingDust: boolean; darkSmoke: boolean } {
    const v = this.activeVehicle;
    if (!v) return { distMoved: 0, kickingDust: false, darkSmoke: false };

    const { braking, distMoved, kickingDust } = this.physics.updatePlayerVehicle(
      v,
      world,
      input,
      dt,
      world.weather.wetness > 0.35,
      onCollision,
      upgrades
    );

    // Solid bump collision against nearby parked or traffic vehicles (prevents ghosting)
    for (let i = 0; i < otherVehicles.length; i++) {
      const other = otherVehicles[i];
      if (other === v || !other.mesh.visible) continue;
      const dx = v.pos.x - other.pos.x;
      const dz = v.pos.z - other.pos.z;
      const minDist = v.spec.radius + other.spec.radius - 0.15;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const push = minDist - dist;
        v.pos.x += (dx / dist) * push;
        v.pos.z += (dz / dist) * push;
        const impact = Math.abs(v.speed);
        if (impact > 4.5) {
          v.applyDamage(Math.min(10, impact * 0.45));
          onCollision(impact * 0.7);
        }
        v.speed *= -0.18;
      }
    }

    v.setLights(isNight ? 1 : 0, braking);
    player.pos.set(v.pos.x, 0, v.pos.z);
    player.yaw = v.yaw;
    return { distMoved, kickingDust, darkSmoke: v.health < 55 && !v.onDirt && !braking };
  }
}
