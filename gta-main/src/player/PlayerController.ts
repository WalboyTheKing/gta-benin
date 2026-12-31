import * as THREE from 'three';
import type { Player } from './Player';
import type { KandiWorld } from '../world/KandiWorld';
import { groundHeightAt } from '../world/KandiData';

export interface InputState {
  forward: number; // -1..1
  right: number;   // -1..1
  sprint: boolean;
  jumpPressed: boolean;
  crouchToggle: boolean;
  horn: boolean;
}

export class PlayerController {
  private readonly moveVec = new THREE.Vector3();
  private readonly forwardVec = new THREE.Vector3();
  private readonly rightVec = new THREE.Vector3();

  public update(
    player: Player,
    world: KandiWorld,
    input: InputState,
    cameraYaw: number,
    dt: number,
    onFootstep: (sprinting: boolean) => void,
    clampFn?: (x: number, z: number) => { x: number; z: number }
  ): void {
    if (input.crouchToggle) {
      player.crouching = !player.crouching;
    }

    // Camera-relative horizontal basis
    this.forwardVec.set(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
    this.rightVec.set(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));

    this.moveVec.set(0, 0, 0);
    this.moveVec.addScaledVector(this.forwardVec, input.forward);
    this.moveVec.addScaledVector(this.rightVec, input.right);

    const hasInput = this.moveVec.lengthSq() > 0.001;
    if (hasInput) {
      this.moveVec.normalize();
    }

    const wantsSprint = input.sprint && hasInput && !player.crouching && player.stamina > 4;
    player.sprinting = wantsSprint;
    if (wantsSprint) {
      player.stamina = Math.max(0, player.stamina - dt * 18);
    } else {
      player.stamina = Math.min(100, player.stamina + dt * (hasInput ? 6 : 16));
    }

    const targetSpeed = !hasInput
      ? 0
      : player.crouching
        ? 2.4
        : wantsSprint
          ? 8.8
          : 4.8;

    player.speed = THREE.MathUtils.damp(player.speed, targetSpeed, 12, dt);

    if (hasInput) {
      const targetYaw = Math.atan2(this.moveVec.x, this.moveVec.z);
      let diff = targetYaw - player.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.yaw += diff * Math.min(1, dt * 12);

      const nx = player.pos.x + this.moveVec.x * player.speed * dt;
      const nz = player.pos.z + this.moveVec.z * player.speed * dt;
      const col = clampFn ? clampFn(nx, nz) : world.resolveCircleCollision(nx, nz, player.radius);
      player.pos.x = col.x;
      player.pos.z = col.z;

      if (player.grounded) {
        onFootstep(wantsSprint);
      }
    }

    // Jump & gravity
    if (input.jumpPressed && player.grounded) {
      player.velY = 6.6;
      player.grounded = false;
      player.crouching = false;
    }

    const groundY = groundHeightAt(player.pos.x, player.pos.z);
    if (!player.grounded) {
      player.velY -= 18.5 * dt;
      player.pos.y += player.velY * dt;
      if (player.pos.y <= groundY) {
        player.pos.y = groundY;
        player.velY = 0;
        player.grounded = true;
      }
    } else {
      player.pos.y = groundY;
    }

    if (player.interactingTimer > 0) {
      player.interactingTimer = Math.max(0, player.interactingTimer - dt);
    }

    player.syncTransform();
  }
}
