import * as THREE from 'three';
import type { AssetManager } from '../core/AssetManager';
import { createCharacterRig, type CharacterLimbs } from '../player/Player';

export interface NPCConfig {
  id: string;
  name: string;
  role: string;
  x: number;
  z: number;
  yaw?: number;
  shirt: number;
  pants: number;
  skin: number;
  accent: number;
  hat?: boolean;
  isQuestNpc?: boolean;
  patrol?: Array<{ x: number; z: number }>;
  greetings?: string[];
  pose?: 'idle' | 'working' | 'sitting';
}

export class NPC {
  public readonly id: string;
  public readonly name: string;
  public readonly role: string;
  public readonly isQuestNpc: boolean;
  public readonly pose: 'idle' | 'working' | 'sitting';
  public readonly rig: CharacterLimbs;
  public readonly mesh: THREE.Group;
  public readonly markerMesh: THREE.Mesh | null;
  public readonly greetings: string[];
  public readonly patrol: Array<{ x: number; z: number }>;

  public pos = new THREE.Vector3();
  public yaw: number;
  public waypointIndex = 0;
  public waitTimer = 0;
  public animPhase = Math.random() * Math.PI * 2;
  public moving = false;

  constructor(cfg: NPCConfig, assets: AssetManager) {
    this.id = cfg.id;
    this.name = cfg.name;
    this.role = cfg.role;
    this.isQuestNpc = Boolean(cfg.isQuestNpc);
    this.pose = cfg.pose ?? 'idle';
    this.patrol = cfg.patrol ?? [];
    this.greetings = cfg.greetings ?? [
      'Bonjour et bienvenue à Kandi !',
      'La route est belle aujourd’hui dans l’Alibori.',
      'Que la journée soit fructueuse.',
    ];

    this.rig = createCharacterRig(assets, {
      shirt: cfg.shirt,
      pants: cfg.pants,
      skin: cfg.skin,
      accent: cfg.accent,
      shoe: 0x26201c,
      hat: cfg.hat,
    });
    this.mesh = this.rig.root;
    this.pos.set(cfg.x, 0, cfg.z);
    this.yaw = cfg.yaw ?? 0;
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.yaw;

    if (this.isQuestNpc) {
      const markerGeo = new THREE.OctahedronGeometry(0.24, 0);
      const markerMat = new THREE.MeshBasicMaterial({ color: 0xfcd116 });
      this.markerMesh = new THREE.Mesh(markerGeo, markerMat);
      this.markerMesh.position.set(0, 2.25, 0);
      this.markerMesh.visible = false;
      this.mesh.add(this.markerMesh);
    } else {
      this.markerMesh = null;
    }
  }

  public setQuestHighlight(active: boolean): void {
    if (this.markerMesh) {
      this.markerMesh.visible = active;
    }
  }
}
