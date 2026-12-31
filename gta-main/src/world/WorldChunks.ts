import * as THREE from 'three';

export interface ChunkEntry {
  key: string;
  cx: number;
  cz: number;
  group: THREE.Group;
}

export class WorldChunks {
  public readonly chunkSize: number;
  private readonly chunks = new Map<string, ChunkEntry>();
  private readonly root: THREE.Group;

  constructor(root: THREE.Group, chunkSize = 75) {
    this.root = root;
    this.chunkSize = chunkSize;
  }

  public addToChunk(x: number, z: number, obj: THREE.Object3D): void {
    const cx = Math.floor(x / this.chunkSize);
    const cz = Math.floor(z / this.chunkSize);
    const key = `${cx},${cz}`;
    let entry = this.chunks.get(key);
    if (!entry) {
      const group = new THREE.Group();
      group.name = `chunk_${key}`;
      this.root.add(group);
      entry = { key, cx, cz, group };
      this.chunks.set(key, entry);
    }
    entry.group.add(obj);
  }

  public updateVisibility(playerX: number, playerZ: number, activeRadius: number): void {
    const pcx = Math.floor(playerX / this.chunkSize);
    const pcz = Math.floor(playerZ / this.chunkSize);
    const maxChunkDist = Math.ceil(activeRadius / this.chunkSize) + 1;
    this.chunks.forEach((entry) => {
      const d = Math.max(Math.abs(entry.cx - pcx), Math.abs(entry.cz - pcz));
      entry.group.visible = d <= maxChunkDist;
    });
  }
}
