import type { Vehicle } from './Vehicle';
import type { KandiWorld } from '../world/KandiWorld';
import type { InputState } from '../player/PlayerController';
import { isOnRoad } from '../world/KandiData';

export class VehiclePhysics {
  public updatePlayerVehicle(
    vehicle: Vehicle,
    world: KandiWorld,
    input: InputState,
    dt: number,
    isWet: boolean,
    onCollision: (impactSpeed: number) => void,
    upgrades: string[] = []
  ): { braking: boolean; distMoved: number; kickingDust: boolean } {
    const spec = vehicle.spec;
    const hasEngineUp = upgrades.includes('engine');
    const hasSuspUp = upgrades.includes('suspension');
    const engineMult = hasEngineUp ? 1.16 : 1.0;
    const throttle = input.forward;
    const steerInput = -input.right;
    const braking = throttle < -0.1 && vehicle.speed > 1.0;
    const prevSpeed = vehicle.speed;

    vehicle.onDirt = !isOnRoad(vehicle.pos.x, vehicle.pos.z, 0.5);

    if (throttle > 0.05) {
      vehicle.speed += spec.accel * engineMult * throttle * dt;
    } else if (throttle < -0.05) {
      if (vehicle.speed > 0.4) {
        vehicle.speed -= spec.brake * (hasSuspUp ? 1.1 : 1.0) * dt;
      } else {
        vehicle.speed += spec.accel * 0.55 * throttle * dt;
      }
    } else {
      const drag = isWet ? 2.4 : vehicle.onDirt ? (hasSuspUp ? 3.1 : 3.8) : 3.0;
      if (vehicle.speed > 0) vehicle.speed = Math.max(0, vehicle.speed - drag * dt);
      else if (vehicle.speed < 0) vehicle.speed = Math.min(0, vehicle.speed + drag * dt);
    }

    const surfaceMaxMult = vehicle.onDirt ? (hasSuspUp ? 0.96 : 0.86) : isWet ? 0.9 : 1.0;
    const boost = input.sprint ? 1.12 : 1.0;
    vehicle.speed = Math.max(
      -spec.maxSpeed * 0.4,
      Math.min(spec.maxSpeed * engineMult * surfaceMaxMult * boost, vehicle.speed)
    );
    vehicle.accelRate = (vehicle.speed - prevSpeed) / Math.max(0.001, dt);

    const grip = isWet ? 0.82 : vehicle.onDirt ? (hasSuspUp ? 0.98 : 0.9) : 1.0;
    vehicle.steer = steerInput;
    if (Math.abs(vehicle.speed) > 0.35) {
      const dir = vehicle.speed >= 0 ? 1 : -1;
      const speedFactor = Math.min(1, Math.abs(vehicle.speed) / 6.2);
      const highSpeedStabilize = Math.max(0.58, 1 - Math.abs(vehicle.speed) * 0.015);
      vehicle.yaw += steerInput * spec.turnRate * grip * speedFactor * highSpeedStabilize * dir * dt;
    }

    const prevX = vehicle.pos.x;
    const prevZ = vehicle.pos.z;
    const nx = prevX + Math.sin(vehicle.yaw) * vehicle.speed * dt;
    const nz = prevZ + Math.cos(vehicle.yaw) * vehicle.speed * dt;
    const col = world.resolveCircleCollision(nx, nz, spec.radius);

    if (col.hit) {
      const impact = Math.abs(vehicle.speed);
      if (impact > 4.2) {
        vehicle.applyDamage(Math.min(18, impact * 0.72));
        onCollision(impact);
      }
      vehicle.speed *= -0.22;
      vehicle.accelRate = -impact * 2.5;
    }

    vehicle.pos.x = col.x;
    vehicle.pos.z = col.z;
    vehicle.syncTransform(dt);

    const distMoved = Math.hypot(vehicle.pos.x - prevX, vehicle.pos.z - prevZ);
    const kickingDust =
      (vehicle.onDirt && Math.abs(vehicle.speed) > 4.5) ||
      (braking && Math.abs(vehicle.speed) > 6.5) ||
      (vehicle.health < 55 && Math.random() < 0.3);
    return { braking, distMoved, kickingDust };
  }
}
