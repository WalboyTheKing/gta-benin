import type { CharacterLimbs } from './Player';

export class PlayerAnimator {
  private phase = 0;

  public update(
    rig: CharacterLimbs,
    dt: number,
    opts: {
      speed: number;
      grounded: boolean;
      crouching: boolean;
      sprinting: boolean;
      interacting: boolean;
      carrying: boolean;
      inVehicle: boolean;
    }
  ): void {
    if (opts.inVehicle) return;

    const moving = opts.speed > 0.25;
    const freq = opts.sprinting ? 13.5 : opts.crouching ? 5.5 : 8.8;
    if (moving && opts.grounded) {
      this.phase += dt * freq * Math.min(1.4, 0.55 + opts.speed * 0.14);
    } else {
      this.phase += dt * 1.8;
    }

    const baseHipY = opts.crouching ? 0.66 : 0.92;
    const bob = moving && opts.grounded ? Math.abs(Math.sin(this.phase)) * (opts.sprinting ? 0.085 : 0.045) : Math.sin(this.phase) * 0.015;
    rig.body.position.y = baseHipY + bob;
    rig.body.rotation.x = opts.crouching ? 0.24 : opts.sprinting ? 0.16 : moving ? 0.05 : 0;

    if (!opts.grounded) {
      rig.leftLeg.rotation.x = -0.35;
      rig.rightLeg.rotation.x = 0.42;
      rig.leftArm.rotation.x = -0.55;
      rig.rightArm.rotation.x = -0.4;
    } else if (moving) {
      const amp = opts.sprinting ? 0.85 : opts.crouching ? 0.35 : 0.58;
      const swing = Math.sin(this.phase) * amp;
      rig.leftLeg.rotation.x = swing;
      rig.rightLeg.rotation.x = -swing;
      if (opts.carrying) {
        rig.leftArm.rotation.x = -0.95;
        rig.rightArm.rotation.x = -0.95;
      } else {
        rig.leftArm.rotation.x = -swing * 0.82;
        rig.rightArm.rotation.x = swing * 0.82;
      }
    } else {
      rig.leftLeg.rotation.x *= 0.82;
      rig.rightLeg.rotation.x *= 0.82;
      if (opts.interacting) {
        rig.rightArm.rotation.x = -1.15;
        rig.leftArm.rotation.x = -0.2;
      } else if (opts.carrying) {
        rig.leftArm.rotation.x = -0.95;
        rig.rightArm.rotation.x = -0.95;
      } else {
        rig.leftArm.rotation.x *= 0.82;
        rig.rightArm.rotation.x *= 0.82;
      }
    }
  }
}
