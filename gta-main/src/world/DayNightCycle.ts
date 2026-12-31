import * as THREE from 'three';
import type { WeatherType } from '../types';

export class DayNightCycle {
  public readonly sunLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  public readonly rimLight: THREE.DirectionalLight;
  private readonly sunDisc: THREE.Mesh;
  private readonly sunHalo: THREE.Mesh;
  private readonly skyDome: THREE.Mesh;
  private readonly skyUniforms: {
    topColor: { value: THREE.Color };
    bottomColor: { value: THREE.Color };
    sunDir: { value: THREE.Vector3 };
    cloudColor: { value: THREE.Color };
    cover: { value: number };
    time: { value: number };
  };
  private readonly clouds: THREE.Group;
  private readonly cloudMat: THREE.MeshBasicMaterial;
  private readonly stars: THREE.Points;
  private readonly starsMat: THREE.PointsMaterial;

  private readonly scene: THREE.Scene;
  private readonly fog: THREE.FogExp2;
  private readonly skyColor = new THREE.Color();
  private readonly horizonColor = new THREE.Color();
  private readonly tmpColor = new THREE.Color();

  // Authentic Northern Benin atmospheric palette
  private readonly colNight = new THREE.Color(0x0b1224);
  private readonly colDawn = new THREE.Color(0xda8a56);
  private readonly colMorning = new THREE.Color(0x6fa7de);
  private readonly colNoon = new THREE.Color(0x4b91d4);
  private readonly colAfternoon = new THREE.Color(0x7ba5cf);
  private readonly colSunset = new THREE.Color(0xc96636);

  private readonly fogNight = new THREE.Color(0x101727);
  private readonly fogDawn = new THREE.Color(0xdfaf86);
  private readonly fogDay = new THREE.Color(0xe2d3ba);
  private readonly fogSunset = new THREE.Color(0xd98252);
  private readonly fogCloudy = new THREE.Color(0x9aa4af);
  private readonly fogRain = new THREE.Color(0x555f6b);

  public timeOfDay = 9.25;
  public dayCount = 1;
  private readonly lampMaterials: THREE.MeshStandardMaterial[];
  private readonly lampLights: THREE.PointLight[];
  private readonly windowMaterial: THREE.MeshStandardMaterial;

  constructor(
    scene: THREE.Scene,
    lampMaterials: THREE.MeshStandardMaterial[],
    lampLights: THREE.PointLight[],
    windowMaterial: THREE.MeshStandardMaterial,
    isSoftwareGl: boolean
  ) {
    this.scene = scene;
    this.fog = scene.fog as THREE.FogExp2;
    this.lampMaterials = lampMaterials;
    this.lampLights = lampLights;
    this.windowMaterial = windowMaterial;

    // Gradient Sky Dome shader (zero cost, rich atmospheric depth)
    this.skyUniforms = {
      topColor: { value: new THREE.Color(0x6fa7de) },
      bottomColor: { value: new THREE.Color(0xe2d3ba) },
      sunDir: { value: new THREE.Vector3(0, 1, 0) },
      cloudColor: { value: new THREE.Color(0xffffff) },
      cover: { value: 0.42 },
      time: { value: 0 },
    };
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        varying vec3 vDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vDir = position;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform vec3 sunDir;
        uniform vec3 cloudColor;
        uniform float cover;
        uniform float time;
        varying vec3 vWorldPos;
        varying vec3 vDir;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
        }
        void main() {
          vec3 dir = normalize(vDir);
          float h = dir.y;
          float t = pow(max(h, 0.0), 0.55);
          vec3 col = mix(bottomColor, topColor, t);
          float s = max(dot(dir, sunDir), 0.0);
          col += vec3(1.0, 0.75, 0.45) * (pow(s, 12.0) * 0.22 + pow(s, 400.0) * 0.6) * (1.0 - cover * 0.7) * step(0.0, sunDir.y);
          vec2 uv = dir.xz / (max(h, 0.0) + 0.18) * 1.6 + time;
          float n = noise(uv) * 0.55 + noise(uv * 2.3) * 0.3 + noise(uv * 5.1) * 0.15;
          float c = smoothstep(1.0 - cover, 1.25 - cover, n) * smoothstep(0.02, 0.25, h);
          gl_FragColor = vec4(mix(col, cloudColor, c * 0.85), 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(380, 24, 16), skyMat);
    this.scene.add(this.skyDome);

    // Subtle drifting high savanna clouds (lightweight flattened spheres)
    this.clouds = new THREE.Group();
    this.cloudMat = new THREE.MeshBasicMaterial({
      color: 0xfffaf0,
      transparent: true,
      opacity: 0.52,
      fog: false,
      depthWrite: false,
    });
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const dist = 140 + (i % 3) * 65;
      const cGroup = new THREE.Group();
      cGroup.position.set(Math.cos(ang) * dist, 92 + (i % 4) * 14, Math.sin(ang) * dist);
      for (let j = 0; j < 3; j++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(12 + j * 4, 8, 6), this.cloudMat);
        puff.scale.set(1.8, 0.34, 1.2);
        puff.position.set((j - 1) * 14, (j % 2) * 3, (j - 1) * 4);
        cGroup.add(puff);
      }
      this.clouds.add(cGroup);
    }
    this.clouds.visible = false; // remplacés par les nuages du shader de ciel
    this.scene.add(this.clouds);

    // Twinkling night starfield
    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.15 + Math.random() * 0.85);
      const r = 320;
      starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      starPos[i * 3 + 1] = Math.cos(phi) * r;
      starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starsMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.5,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    this.stars = new THREE.Points(starGeo, this.starsMat);
    this.scene.add(this.stars);

    // Key sun light
    this.sunLight = new THREE.DirectionalLight(0xfff0d4, 2.3);
    this.sunLight.castShadow = !isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 200;
    const d = 62;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Sky/ground hemisphere bounce light
    this.hemiLight = new THREE.HemisphereLight(0xb2d4f0, 0x9b6b43, 0.92);
    this.scene.add(this.hemiLight);

    // Opposite cool rim light for realistic silhouette separation
    this.rimLight = new THREE.DirectionalLight(0x88aad9, 0.38);
    this.rimLight.position.set(-45, 32, -48);
    this.scene.add(this.rimLight);

    // Sun disc & soft glow halo
    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(8.5, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff5d4, fog: false })
    );
    this.sunHalo = new THREE.Mesh(
      new THREE.SphereGeometry(18, 16, 12),
      new THREE.MeshBasicMaterial({
        color: 0xffd794,
        transparent: true,
        opacity: 0.24,
        fog: false,
        depthWrite: false,
      })
    );
    this.scene.add(this.sunDisc, this.sunHalo);
  }

  public setShadowEnabled(enabled: boolean): void {
    this.sunLight.castShadow = enabled;
  }

  public update(dt: number, focusX: number, focusZ: number, weather: WeatherType, paused: boolean): void {
    if (!paused) {
      this.timeOfDay += dt * (1 / 48);
      if (this.timeOfDay >= 24) {
        this.timeOfDay -= 24;
        this.dayCount += 1;
      }
      this.clouds.rotation.y += dt * 0.008;
    }

    this.skyDome.position.set(focusX, 0, focusZ);
    this.clouds.position.set(focusX, 0, focusZ);
    this.stars.position.set(focusX, 0, focusZ);

    const h = this.timeOfDay;
    const sunProgress = ((h - 6) / 13) * Math.PI;
    const isDay = h >= 5.2 && h <= 19.8;
    const elev = isDay ? Math.sin(Math.max(0, Math.min(Math.PI, sunProgress))) : -0.35;
    const azim = isDay ? Math.cos(sunProgress) : 0.4;

    const sunDist = 115;
    const sx = focusX + azim * sunDist;
    const sy = Math.max(-18, elev * sunDist);
    const sz = focusZ + 52;
    this.sunLight.position.set(sx, Math.max(12, sy), sz);
    this.sunLight.target.position.set(focusX, 0, focusZ);
    this.sunLight.target.updateMatrixWorld();

    const sunVisible = sy > -2 && weather !== 'rain';
    this.sunDisc.visible = sunVisible;
    this.sunHalo.visible = sunVisible;
    const discX = focusX + azim * 245;
    const discY = Math.max(-8, elev * 225);
    const discZ = focusZ + 115;
    this.sunDisc.position.set(discX, discY, discZ);
    this.sunHalo.position.set(discX, discY, discZ);

    // Sky & fog interpolation
    if (h < 5.5 || h >= 20) {
      this.skyColor.copy(this.colNight);
      this.horizonColor.copy(this.fogNight);
    } else if (h < 7.2) {
      const t = (h - 5.5) / 1.7;
      this.skyColor.copy(this.colNight).lerp(this.colDawn, t);
      this.horizonColor.copy(this.fogNight).lerp(this.fogDawn, t);
    } else if (h < 10) {
      const t = (h - 7.2) / 2.8;
      this.skyColor.copy(this.colDawn).lerp(this.colMorning, t);
      this.horizonColor.copy(this.fogDawn).lerp(this.fogDay, t);
    } else if (h < 15) {
      const t = (h - 10) / 5;
      this.skyColor.copy(this.colMorning).lerp(this.colNoon, t);
      this.horizonColor.copy(this.fogDay);
    } else if (h < 17.5) {
      const t = (h - 15) / 2.5;
      this.skyColor.copy(this.colNoon).lerp(this.colAfternoon, t);
      this.horizonColor.copy(this.fogDay);
    } else if (h < 19) {
      const t = (h - 17.5) / 1.5;
      this.skyColor.copy(this.colAfternoon).lerp(this.colSunset, t);
      this.horizonColor.copy(this.fogDay).lerp(this.fogSunset, t);
    } else {
      const t = (h - 19) / 1.0;
      this.skyColor.copy(this.colSunset).lerp(this.colNight, t);
      this.horizonColor.copy(this.fogSunset).lerp(this.fogNight, t);
    }

    let weatherSunMult = 1.0;
    let fogDensity = 0.0034;
    if (weather === 'cloudy') {
      this.skyColor.lerp(this.fogCloudy, 0.52);
      this.horizonColor.lerp(this.fogCloudy, 0.58);
      weatherSunMult = 0.58;
      fogDensity = 0.0048;
      this.cloudMat.color.setHex(0xd4dae0);
      this.cloudMat.opacity = 0.72;
    } else if (weather === 'rain') {
      this.skyColor.lerp(this.fogRain, 0.72);
      this.horizonColor.lerp(this.fogRain, 0.78);
      weatherSunMult = 0.34;
      fogDensity = 0.0068;
      this.cloudMat.color.setHex(0x6c7682);
      this.cloudMat.opacity = 0.85;
    } else {
      this.cloudMat.color.setHex(h > 17.2 || h < 7.2 ? 0xffd7b0 : 0xfffaf0);
      this.cloudMat.opacity = h < 5.5 || h > 19.6 ? 0.14 : 0.44;
    }

    this.skyUniforms.topColor.value.copy(this.skyColor);
    this.skyUniforms.bottomColor.value.copy(this.horizonColor);
    this.scene.background = this.horizonColor;
    this.fog.color.copy(this.horizonColor);
    this.fog.density = fogDensity;

    const sunFactor = Math.max(0, Math.min(1, elev * 1.4));
    const sky = this.skyUniforms;
    sky.sunDir.value.set(azim * 245, elev * 225, 115).normalize();
    sky.cloudColor.value.copy(this.horizonColor).lerp(new THREE.Color(0xffffff), sunFactor * 0.75);
    sky.cover.value = weather === 'rain' ? 0.85 : weather === 'cloudy' ? 0.68 : 0.42;
    if (!paused) sky.time.value += dt * 0.006;
    this.sunLight.intensity = (0.2 + sunFactor * 2.3) * weatherSunMult;
    this.tmpColor.setRGB(1, 0.8 + sunFactor * 0.16, 0.58 + sunFactor * 0.34);
    this.sunLight.color.copy(this.tmpColor);

    this.hemiLight.intensity = (0.3 + sunFactor * 0.74) * (weather === 'rain' ? 0.82 : 1);
    this.hemiLight.color.copy(this.skyColor).lerp(new THREE.Color(0xffffff), 0.32);
    this.rimLight.intensity = 0.18 + sunFactor * 0.25;

    const isDark = h < 6.4 || h > 18.2;
    const nightIntensity = isDark
      ? h < 6.4
        ? Math.min(1, (6.4 - h) / 0.8)
        : Math.min(1, (h - 18.2) / 0.8)
      : weather === 'rain'
        ? 0.38
        : 0;

    this.starsMat.opacity = weather === 'rain' ? 0 : Math.min(0.92, nightIntensity * 0.92);

    for (const lm of this.lampMaterials) {
      lm.emissiveIntensity = 0.12 + nightIntensity * 2.2;
    }
    for (const pl of this.lampLights) {
      pl.intensity = nightIntensity * 14;
    }
    this.windowMaterial.emissiveIntensity = nightIntensity * 0.95;
  }

  public isNight(): boolean {
    return this.timeOfDay < 6.3 || this.timeOfDay > 18.4;
  }
}
