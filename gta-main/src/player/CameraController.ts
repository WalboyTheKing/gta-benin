import * as THREE from 'three';
import type { CameraMode } from '../types';

export class CameraController {
  public yaw = Math.PI; // looking toward +Z from behind at spawn
  public pitch = 0.28;
  public mode: CameraMode = 'third';
  public sensitivity = 1.0;
  public invertY = false;

  private readonly currentPos = new THREE.Vector3(0, 8, -14);
  private readonly targetPos = new THREE.Vector3();
  private readonly lookTarget = new THREE.Vector3();
  private readonly currentLook = new THREE.Vector3();
  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  private readonly dom: HTMLElement;
  private orbitCooldown = 0;

  private onDown: (e: PointerEvent) => void;
  private onMove: (e: PointerEvent) => void;
  private onUp: () => void;

  constructor(dom: HTMLElement) {
    this.dom = dom;
    this.onDown = (e: PointerEvent) => {
      if (e.button === 0 || e.button === 2 || e.pointerType === 'touch') {
        this.dragging = true;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
      }
    };
    this.onMove = (e: PointerEvent) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      const sens = 0.0046 * this.sensitivity;
      this.yaw -= dx * sens;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch + (this.invertY ? -dy : dy) * sens,
        -0.1,
        0.95
      );
      this.orbitCooldown = 1.2;
    };
    this.onUp = () => {
      this.dragging = false;
    };

    dom.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
  }

  public cycleMode(): CameraMode {
    this.mode = this.mode === 'third' ? 'far' : this.mode === 'far' ? 'hood' : 'third';
    return this.mode;
  }

  public snapTo(focus: THREE.Vector3, yaw: number, dist = 4.2, height = 2.0): void {
    this.yaw = yaw;
    this.pitch = 0.24;
    this.currentPos.set(
      focus.x + Math.sin(yaw) * dist,
      focus.y + height,
      focus.z + Math.cos(yaw) * dist
    );
    this.currentLook.set(focus.x, focus.y + 1.4, focus.z);
  }

  public update(
    camera: THREE.PerspectiveCamera,
    focus: THREE.Vector3,
    subjectYaw: number,
    inVehicle: boolean,
    vehicleSpeed: number,
    dt: number,
    menuOrbit: boolean,
    interiorBounds?: { minX: number; maxX: number; minZ: number; maxZ: number }
  ): void {
    if (menuOrbit) {
      // Gentle scenic showcase orbit over Kandi roundabout when on start screen
      this.yaw += dt * 0.14;
      const dist = 34;
      this.targetPos.set(
        Math.sin(this.yaw) * dist,
        14.5,
        Math.cos(this.yaw) * dist
      );
      this.lookTarget.set(0, 2.5, -2);
      this.currentPos.lerp(this.targetPos, Math.min(1, dt * 3));
      this.currentLook.lerp(this.lookTarget, Math.min(1, dt * 3));
      camera.position.copy(this.currentPos);
      camera.lookAt(this.currentLook);
      return;
    }

    if (this.orbitCooldown > 0) this.orbitCooldown -= dt;

    // Gently follow behind vehicle when moving and not manually orbiting
    if (inVehicle && Math.abs(vehicleSpeed) > 1.5 && !this.dragging && this.orbitCooldown <= 0) {
      const desiredYaw = subjectYaw + Math.PI;
      let diff = desiredYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 3.8);
    }

    if (this.mode === 'hood' && inVehicle) {
      this.targetPos.set(
        focus.x + Math.sin(subjectYaw) * 0.65,
        focus.y + 1.85,
        focus.z + Math.cos(subjectYaw) * 0.65
      );
      this.lookTarget.set(
        focus.x + Math.sin(subjectYaw) * 18,
        focus.y + 1.4,
        focus.z + Math.cos(subjectYaw) * 18
      );
    } else {
      const baseDist = interiorBounds
        ? 3.4
        : inVehicle
          ? this.mode === 'far' ? 12.2 : 8.4
          : this.mode === 'far' ? 9.2 : 6.2;
      const dist = baseDist + (inVehicle ? Math.min(2.2, Math.abs(vehicleSpeed) * 0.08) : 0);
      const heightOffset = interiorBounds ? 1.55 : inVehicle ? 2.6 : 1.75;
      const clampedPitch = interiorBounds ? THREE.MathUtils.clamp(this.pitch, -0.05, 0.38) : this.pitch;
      const cp = Math.cos(clampedPitch);
      const sp = Math.sin(clampedPitch);

      this.targetPos.set(
        focus.x + Math.sin(this.yaw) * dist * cp,
        interiorBounds
          ? THREE.MathUtils.clamp(focus.y + heightOffset + dist * sp, 1.15, 3.25)
          : Math.max(1.15, focus.y + heightOffset + dist * sp),
        focus.z + Math.cos(this.yaw) * dist * cp
      );
      if (interiorBounds) {
        this.targetPos.x = THREE.MathUtils.clamp(this.targetPos.x, interiorBounds.minX + 0.15, interiorBounds.maxX - 0.15);
        this.targetPos.z = THREE.MathUtils.clamp(this.targetPos.z, interiorBounds.minZ + 0.15, interiorBounds.maxZ - 0.15);
      }
      this.lookTarget.set(focus.x, focus.y + (inVehicle ? 1.3 : 1.45), focus.z);
    }

    const dampK = this.mode === 'hood' && inVehicle ? 18 : interiorBounds ? 12 : 8.5;
    this.currentPos.x = THREE.MathUtils.damp(this.currentPos.x, this.targetPos.x, dampK, dt);
    this.currentPos.y = THREE.MathUtils.damp(this.currentPos.y, this.targetPos.y, dampK, dt);
    this.currentPos.z = THREE.MathUtils.damp(this.currentPos.z, this.targetPos.z, dampK, dt);

    this.currentLook.x = THREE.MathUtils.damp(this.currentLook.x, this.lookTarget.x, 12, dt);
    this.currentLook.y = THREE.MathUtils.damp(this.currentLook.y, this.lookTarget.y, 12, dt);
    this.currentLook.z = THREE.MathUtils.damp(this.currentLook.z, this.lookTarget.z, 12, dt);

    camera.position.copy(this.currentPos);
    camera.lookAt(this.currentLook);

    // Subtle dynamic FOV cue when speeding
    const targetFov = inVehicle ? 58 + Math.min(13, Math.abs(vehicleSpeed) * 0.42) : 58;
    if (Math.abs(camera.fov - targetFov) > 0.1) {
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5, dt);
      camera.updateProjectionMatrix();
    }
  }

  public dispose(): void {
    this.dom.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
  }
}
