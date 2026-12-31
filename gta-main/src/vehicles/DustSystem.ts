import * as THREE from 'three';
import type { AssetManager } from '../core/AssetManager';

interface DustPuff {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  life: number;
  maxLife: number;
  vy: number;
  growth: number;
}

export class DustSystem {
  private readonly puffs: DustPuff[] = [];
  private cursor = 0;
  private cooldown = 0;

  constructor(scene: THREE.Scene, assets: AssetManager, maxPuffs = 38) {
    for (let i = 0; i < maxPuffs; i++) {
      const mat = new THREE.SpriteMaterial({
        map: assets.textures.dustPuff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      scene.add(sprite);
      this.puffs.push({ sprite, mat, life: 0, maxLife: 0.7, vy: 0.8, growth: 1.8 });
    }
  }

  public emit(x: number, y: number, z: number, darkSmoke = false): void {
    if (this.cooldown > 0) return;
    this.cooldown = darkSmoke ? 0.09 : 0.055;
    const p = this.puffs[this.cursor];
    this.cursor = (this.cursor + 1) % this.puffs.length;
    p.sprite.position.set(x + (Math.random() - 0.5) * 0.5, y, z + (Math.random() - 0.5) * 0.5);
    p.sprite.scale.setScalar(darkSmoke ? 0.75 : 0.65);
    p.mat.color.setHex(darkSmoke ? 0x454a50 : 0xcfa078);
    p.mat.opacity = darkSmoke ? 0.42 : 0.46;
    p.life = 0.001;
    p.maxLife = darkSmoke ? 0.95 : 0.65;
    p.vy = darkSmoke ? 1.8 : 0.65;
    p.growth = darkSmoke ? 1.9 : 2.3;
    p.sprite.visible = true;
  }

  public update(dt: number): void {
    if (this.cooldown > 0) this.cooldown -= dt;
    for (const p of this.puffs) {
      if (!p.sprite.visible) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.sprite.visible = false;
        continue;
      }
      const t = p.life / p.maxLife;
      p.sprite.position.y += p.vy * dt;
      const s = 0.65 + t * p.growth;
      p.sprite.scale.setScalar(s);
      p.mat.opacity = (1 - t) * 0.42;
    }
  }
}
