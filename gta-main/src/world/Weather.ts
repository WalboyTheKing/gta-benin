import * as THREE from 'three';
import type { WeatherType } from '../types';
import type { AssetManager } from '../core/AssetManager';

export class WeatherSystem {
  public current: WeatherType = 'sunny';
  public mode: 'auto' | WeatherType = 'auto';
  public wetness = 0;

  private readonly rainCount = 900;
  private readonly rainPoints: THREE.LineSegments;
  private readonly positions: Float32Array;
  private readonly velocities: Float32Array;
  private autoTimer = 95;

  constructor(scene: THREE.Scene) {
    this.positions = new Float32Array(this.rainCount * 6);
    this.velocities = new Float32Array(this.rainCount);
    for (let i = 0; i < this.rainCount; i++) {
      const x = (Math.random() - 0.5) * 90;
      const y = Math.random() * 40;
      const z = (Math.random() - 0.5) * 90;
      const idx = i * 6;
      this.positions[idx] = x;
      this.positions[idx + 1] = y;
      this.positions[idx + 2] = z;
      this.positions[idx + 3] = x + 0.14;
      this.positions[idx + 4] = y - 1.3;
      this.positions[idx + 5] = z;
      this.velocities[i] = 24 + Math.random() * 14;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xd0e2f0,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.rainPoints = new THREE.LineSegments(geo, mat);
    this.rainPoints.frustumCulled = false;
    this.rainPoints.visible = false;
    scene.add(this.rainPoints);
  }

  public setMode(mode: 'auto' | WeatherType): void {
    this.mode = mode;
    if (mode !== 'auto') {
      this.current = mode;
    }
  }

  public setWeather(w: WeatherType): void {
    this.current = w;
  }

  public update(
    dt: number,
    playerX: number,
    playerZ: number,
    assets: AssetManager,
    paused: boolean,
    forceHideRain = false
  ): void {
    if (!paused && this.mode === 'auto') {
      this.autoTimer -= dt;
      if (this.autoTimer <= 0) {
        const roll = Math.random();
        this.current = roll < 0.62 ? 'sunny' : roll < 0.85 ? 'cloudy' : 'rain';
        this.autoTimer = 70 + Math.random() * 90;
      }
    }

    const targetWet = this.current === 'rain' ? 1 : 0;
    const prevWet = this.wetness;
    this.wetness = THREE.MathUtils.damp(this.wetness, targetWet, this.current === 'rain' ? 0.35 : 0.12, dt);
    if (Math.abs(this.wetness - prevWet) > 0.005) {
      assets.applyWetness(this.wetness);
    }

    const isRain = this.current === 'rain' && !forceHideRain;
    this.rainPoints.visible = isRain;
    if (!isRain) return;

    const arr = this.positions;
    for (let i = 0; i < this.rainCount; i++) {
      const idx = i * 6;
      const v = this.velocities[i];
      let x = arr[idx];
      let y = arr[idx + 1] - v * dt;
      let z = arr[idx + 2];
      if (y < 0) {
        x = playerX + (Math.random() - 0.5) * 90;
        y = 32 + Math.random() * 14;
        z = playerZ + (Math.random() - 0.5) * 90;
      } else if (Math.abs(x - playerX) > 48 || Math.abs(z - playerZ) > 48) {
        x = playerX + (Math.random() - 0.5) * 90;
        z = playerZ + (Math.random() - 0.5) * 90;
      }
      arr[idx] = x;
      arr[idx + 1] = y;
      arr[idx + 2] = z;
      arr[idx + 3] = x + 0.18;
      arr[idx + 4] = y - 1.35;
      arr[idx + 5] = z;
    }
    this.rainPoints.geometry.attributes.position.needsUpdate = true;
  }
}
