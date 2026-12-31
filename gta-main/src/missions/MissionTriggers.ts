import * as THREE from 'three';

export class MissionTriggers {
  public readonly group: THREE.Group;
  private readonly ringMesh: THREE.Mesh;
  private readonly beamMesh: THREE.Mesh;
  private readonly parcelMesh: THREE.Mesh;
  private elapsed = 0;

  constructor(scene: THREE.Scene) {
    this.group = new THREE.Group();
    this.group.visible = false;

    const ringGeo = new THREE.RingGeometry(1.6, 2.35, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfcd116,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.ringMesh = new THREE.Mesh(ringGeo, ringMat);
    this.ringMesh.position.y = 0.14;
    this.group.add(this.ringMesh);

    const beamGeo = new THREE.CylinderGeometry(1.5, 1.5, 16, 24, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfcd116,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.beamMesh = new THREE.Mesh(beamGeo, beamMat);
    this.beamMesh.position.y = 8;
    this.group.add(this.beamMesh);

    this.parcelMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.45, 0.55),
      new THREE.MeshStandardMaterial({
        color: 0xc8924d,
        roughness: 0.72,
        emissive: 0x5c3e14,
        emissiveIntensity: 0.35,
      })
    );
    this.parcelMesh.position.y = 0.85;
    this.parcelMesh.visible = false;
    this.group.add(this.parcelMesh);

    scene.add(this.group);
  }

  public setTarget(x: number | null, z: number | null, showParcel: boolean, color = 0xfcd116): void {
    if (x === null || z === null) {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;
    this.group.position.set(x, 0, z);
    this.parcelMesh.visible = showParcel;
    (this.ringMesh.material as THREE.MeshBasicMaterial).color.setHex(color);
    (this.beamMesh.material as THREE.MeshBasicMaterial).color.setHex(color);
  }

  public update(dt: number): void {
    if (!this.group.visible) return;
    this.elapsed += dt;
    const s = 1 + Math.sin(this.elapsed * 3.5) * 0.08;
    this.ringMesh.scale.set(s, s, s);
    this.beamMesh.rotation.y += dt * 0.5;
    if (this.parcelMesh.visible) {
      this.parcelMesh.position.y = 0.85 + Math.sin(this.elapsed * 3.0) * 0.12;
      this.parcelMesh.rotation.y += dt * 1.4;
    }
  }
}
