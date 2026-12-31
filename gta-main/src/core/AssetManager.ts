import * as THREE from 'three';

function makeRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export class AssetManager {
  public readonly textures: Record<string, THREE.CanvasTexture> = {};
  public readonly materials: Record<string, THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial> = {};
  private maxAnisotropy = 1;

  public init(renderer: THREE.WebGLRenderer): void {
    this.maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

    // Albedo textures (sRGB)
    this.textures.laterite = this.createLateriteTexture();
    this.textures.savannaGrass = this.createSavannaTexture();
    this.textures.asphalt = this.createAsphaltTexture();
    this.textures.concrete = this.createConcreteTexture();
    this.textures.paving = this.createPavingTileTexture();
    this.textures.plasterWarm = this.createPlasterTexture('#dfd2bc', '#c4b195', 101);
    this.textures.plasterOchre = this.createPlasterTexture('#d1985e', '#b17840', 202);
    this.textures.plasterWhite = this.createPlasterTexture('#ece8df', '#d1cabd', 303);
    this.textures.plasterGreen = this.createPlasterTexture('#c4d6c8', '#a0b9a6', 404);
    this.textures.plasterTerracotta = this.createPlasterTexture('#b86b46', '#924f31', 505);
    this.textures.corrugatedTin = this.createCorrugatedTinTexture('#8d9398', '#686e73');
    this.textures.corrugatedRust = this.createCorrugatedTinTexture('#916143', '#66402a');
    this.textures.facadeWindows = this.createFacadeWindowTexture('#dfd4bf', '#2e3c44', '#7a5233');
    this.textures.facadeAdmin = this.createFacadeWindowTexture('#d8be94', '#1f323b', '#1b5e3f');
    this.textures.wood = this.createWoodTexture();
    this.textures.tarpBlue = this.createFabricTexture('#2c5d92', '#1d4269');
    this.textures.tarpRed = this.createFabricTexture('#a63c2e', '#7e2a20');
    this.textures.tarpGold = this.createFabricTexture('#d69e2e', '#ac7a1a');
    this.textures.tarpGreen = this.createFabricTexture('#246b47', '#184b31');
    this.textures.pagne = this.createWaxPagneTexture();
    this.textures.shadowBlob = this.createContactShadowTexture();
    this.textures.dustPuff = this.createDustPuffTexture();

    // Linear bump maps for crisp surface micro-relief (low GPU cost)
    this.textures.lateriteBump = this.createNoiseBumpTexture(128, 48, 48, 701);
    this.textures.asphaltBump = this.createNoiseBumpTexture(128, 12, 12, 702);
    this.textures.plasterBump = this.createNoiseBumpTexture(128, 2, 1, 703);
    this.textures.tinBump = this.createTinBumpTexture();

    // Shared PBR Materials
    this.materials.laterite = new THREE.MeshStandardMaterial({
      map: this.textures.laterite,
      bumpMap: this.textures.lateriteBump,
      bumpScale: 0.08,
      roughness: 0.94,
      metalness: 0.02,
    });
    this.materials.savanna = new THREE.MeshStandardMaterial({
      map: this.textures.savannaGrass,
      bumpMap: this.textures.lateriteBump,
      bumpScale: 0.06,
      roughness: 0.96,
      metalness: 0.0,
    });
    this.materials.asphalt = new THREE.MeshStandardMaterial({
      map: this.textures.asphalt,
      bumpMap: this.textures.asphaltBump,
      bumpScale: 0.045,
      roughness: 0.85,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.materials.concrete = new THREE.MeshStandardMaterial({
      map: this.textures.concrete,
      bumpMap: this.textures.plasterBump,
      bumpScale: 0.03,
      roughness: 0.88,
      metalness: 0.03,
    });
    this.materials.paving = new THREE.MeshStandardMaterial({
      map: this.textures.paving,
      bumpMap: this.textures.plasterBump,
      bumpScale: 0.04,
      roughness: 0.84,
      metalness: 0.03,
    });
    this.materials.curb = new THREE.MeshStandardMaterial({
      color: 0xd9d4c7,
      roughness: 0.86,
      metalness: 0.02,
    });
    this.materials.curbRed = new THREE.MeshStandardMaterial({
      color: 0xa63c2e,
      roughness: 0.86,
      metalness: 0.02,
    });
    this.materials.roadLine = new THREE.MeshStandardMaterial({
      color: 0xeae4d3,
      roughness: 0.78,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.materials.roadYellow = new THREE.MeshStandardMaterial({
      color: 0xe3a734,
      roughness: 0.76,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.materials.plasterWarm = new THREE.MeshStandardMaterial({
      map: this.textures.plasterWarm,
      bumpMap: this.textures.plasterBump,
      bumpScale: 0.04,
      roughness: 0.91,
      metalness: 0.02,
    });
    this.materials.plasterOchre = new THREE.MeshStandardMaterial({
      map: this.textures.plasterOchre,
      bumpMap: this.textures.plasterBump,
      bumpScale: 0.04,
      roughness: 0.9,
      metalness: 0.02,
    });
    this.materials.plasterWhite = new THREE.MeshStandardMaterial({
      map: this.textures.plasterWhite,
      bumpMap: this.textures.plasterBump,
      bumpScale: 0.035,
      roughness: 0.88,
      metalness: 0.02,
    });
    this.materials.plasterGreen = new THREE.MeshStandardMaterial({
      map: this.textures.plasterGreen,
      bumpMap: this.textures.plasterBump,
      bumpScale: 0.035,
      roughness: 0.88,
      metalness: 0.02,
    });
    this.materials.plasterTerracotta = new THREE.MeshStandardMaterial({
      map: this.textures.plasterTerracotta,
      bumpMap: this.textures.plasterBump,
      bumpScale: 0.05,
      roughness: 0.92,
      metalness: 0.02,
    });
    this.materials.tin = new THREE.MeshStandardMaterial({
      map: this.textures.corrugatedTin,
      bumpMap: this.textures.tinBump,
      bumpScale: 0.07,
      roughness: 0.45,
      metalness: 0.68,
    });
    this.materials.tinRust = new THREE.MeshStandardMaterial({
      map: this.textures.corrugatedRust,
      bumpMap: this.textures.tinBump,
      bumpScale: 0.08,
      roughness: 0.72,
      metalness: 0.36,
    });
    this.materials.windowGlass = new THREE.MeshStandardMaterial({
      color: 0x263842,
      roughness: 0.16,
      metalness: 0.72,
      emissive: 0xffc670,
      emissiveIntensity: 0,
    });
    this.materials.facadeWindows = new THREE.MeshStandardMaterial({
      map: this.textures.facadeWindows,
      bumpMap: this.textures.plasterBump,
      bumpScale: 0.03,
      roughness: 0.74,
      metalness: 0.08,
    });
    this.materials.facadeAdmin = new THREE.MeshStandardMaterial({
      map: this.textures.facadeAdmin,
      bumpMap: this.textures.plasterBump,
      bumpScale: 0.03,
      roughness: 0.7,
      metalness: 0.1,
    });
    this.materials.wood = new THREE.MeshStandardMaterial({
      map: this.textures.wood,
      roughness: 0.84,
      metalness: 0.02,
    });
    this.materials.darkMetal = new THREE.MeshStandardMaterial({
      color: 0x2b3036,
      roughness: 0.38,
      metalness: 0.8,
    });
    this.materials.chrome = new THREE.MeshStandardMaterial({
      color: 0xd5dae0,
      roughness: 0.18,
      metalness: 0.94,
    });
    this.materials.solarPanel = new THREE.MeshStandardMaterial({
      color: 0x162b4a,
      roughness: 0.22,
      metalness: 0.68,
    });
    this.materials.rubber = new THREE.MeshStandardMaterial({
      color: 0x1c1e20,
      roughness: 0.88,
      metalness: 0.05,
    });
    this.materials.bark = new THREE.MeshStandardMaterial({
      color: 0x594435,
      bumpMap: this.textures.lateriteBump,
      bumpScale: 0.09,
      roughness: 0.95,
      metalness: 0.0,
    });
    this.materials.foliage = new THREE.MeshStandardMaterial({
      color: 0xffffff, // tinted per instance
      roughness: 0.84,
      metalness: 0.0,
    });
    this.materials.tarpBlue = new THREE.MeshStandardMaterial({
      map: this.textures.tarpBlue,
      roughness: 0.8,
      side: THREE.DoubleSide,
    });
    this.materials.tarpRed = new THREE.MeshStandardMaterial({
      map: this.textures.tarpRed,
      roughness: 0.8,
      side: THREE.DoubleSide,
    });
    this.materials.tarpGold = new THREE.MeshStandardMaterial({
      map: this.textures.tarpGold,
      roughness: 0.8,
      side: THREE.DoubleSide,
    });
    this.materials.tarpGreen = new THREE.MeshStandardMaterial({
      map: this.textures.tarpGreen,
      roughness: 0.8,
      side: THREE.DoubleSide,
    });
    this.materials.pagne = new THREE.MeshStandardMaterial({
      map: this.textures.pagne,
      roughness: 0.82,
      side: THREE.DoubleSide,
    });
    this.materials.beninGreen = new THREE.MeshStandardMaterial({
      color: 0x008751,
      roughness: 0.56,
      metalness: 0.08,
    });
    this.materials.beninYellow = new THREE.MeshStandardMaterial({
      color: 0xfcd116,
      roughness: 0.52,
      metalness: 0.08,
    });
    this.materials.beninRed = new THREE.MeshStandardMaterial({
      color: 0xe8112d,
      roughness: 0.52,
      metalness: 0.08,
    });
    this.materials.lampGlow = new THREE.MeshStandardMaterial({
      color: 0xfff2cf,
      emissive: 0xffc86b,
      emissiveIntensity: 0.15,
      roughness: 0.25,
    });
  }

  private finalizeTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, isSRGB = true): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = this.maxAnisotropy;
    if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  public createSignTexture(title: string, subtitle: string, bg: string, fg: string, accent: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 512, 14);
    ctx.fillRect(0, 114, 512, 14);
    ctx.fillStyle = fg;
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 52);
    ctx.font = '600 22px sans-serif';
    ctx.globalAlpha = 0.88;
    ctx.fillText(subtitle, 256, 90);
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = this.maxAnisotropy;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  public createFuelBoardTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#164d33';
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = '#fcd116';
    ctx.fillRect(0, 0, 256, 68);
    ctx.fillStyle = '#111315';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KANDI FUEL', 128, 46);
    const rows = [
      ['ESSENCE', '680'],
      ['GASOIL', '700'],
      ['MÉLANGE', '750'],
      ['HUILE', '2500'],
    ];
    rows.forEach(([label, price], i) => {
      const y = 135 + i * 86;
      ctx.fillStyle = '#0c1f16';
      ctx.fillRect(18, y - 30, 220, 62);
      ctx.fillStyle = '#f4f1ea';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(label, 30, y + 7);
      ctx.fillStyle = '#fcd116';
      ctx.font = 'bold 28px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(price, 226, y + 9);
    });
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = this.maxAnisotropy;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createNoiseBumpTexture(size: number, rx: number, ry: number, seed: number): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(size, size);
    const rng = makeRng(seed);
    for (let i = 0; i < size * size * 4; i += 4) {
      const v = 90 + Math.floor(rng() * 140);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return this.finalizeTex(canvas, rx, ry, false);
  }

  private createTinBumpTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    for (let x = 0; x < 128; x++) {
      const v = Math.floor(128 + Math.sin((x / 8) * Math.PI * 2) * 100);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, 0, 1, 128);
    }
    return this.finalizeTex(canvas, 2, 2, false);
  }

  private createLateriteTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const rng = makeRng(11);
    ctx.fillStyle = '#b9744a';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4600; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const r = 0.8 + rng() * 3.4;
      const v = rng();
      ctx.fillStyle = v > 0.62 ? 'rgba(220,158,108,0.3)' : v > 0.25 ? 'rgba(142,74,40,0.28)' : 'rgba(92,48,26,0.24)';
      ctx.fillRect(x, y, r, r);
    }
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = 'rgba(235,190,145,0.26)';
      ctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 2, 2);
    }
    return this.finalizeTex(canvas, 48, 48);
  }

  private createSavannaTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const rng = makeRng(22);
    ctx.fillStyle = '#8b8949';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4000; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const w = 1 + rng() * 3;
      const h = 2 + rng() * 5;
      const v = rng();
      ctx.fillStyle = v > 0.64 ? 'rgba(170,150,86,0.36)' : v > 0.3 ? 'rgba(92,114,50,0.34)' : 'rgba(168,108,68,0.26)';
      ctx.fillRect(x, y, w, h);
    }
    return this.finalizeTex(canvas, 60, 60);
  }

  private createAsphaltTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const rng = makeRng(33);
    ctx.fillStyle = '#36393d';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5500; i++) {
      const c = 36 + Math.floor(rng() * 44);
      ctx.fillStyle = `rgba(${c},${c},${c + 2},0.38)`;
      ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
    }
    // subtle tire track sheen & Harmattan laterite dust
    ctx.fillStyle = 'rgba(20,22,25,0.16)';
    ctx.fillRect(46, 0, 34, 256);
    ctx.fillRect(176, 0, 34, 256);
    for (let i = 0; i < 280; i++) {
      ctx.fillStyle = 'rgba(178,112,70,0.14)';
      ctx.fillRect(rng() * 256, rng() * 256, 8 + rng() * 18, 3 + rng() * 7);
    }
    return this.finalizeTex(canvas, 1, 1);
  }

  private createConcreteTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const rng = makeRng(44);
    ctx.fillStyle = '#c4bdb0';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3200; i++) {
      const c = 152 + Math.floor(rng() * 58);
      ctx.fillStyle = `rgba(${c},${c - 4},${c - 10},0.22)`;
      ctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 2, 2 + rng() * 2);
    }
    ctx.strokeStyle = 'rgba(90,82,72,0.24)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 126, 126);
    ctx.strokeRect(128, 128, 127, 127);
    return this.finalizeTex(canvas, 3, 3);
  }

  private createPavingTileTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#b9b0a1';
    ctx.fillRect(0, 0, 256, 256);
    const rng = makeRng(88);
    const tile = 32;
    for (let y = 0; y < 256; y += tile) {
      const offset = (y / tile) % 2 === 0 ? 0 : tile / 2;
      for (let x = -tile; x < 256 + tile; x += tile) {
        const shade = 166 + Math.floor(rng() * 34);
        ctx.fillStyle = `rgb(${shade},${shade - 8},${shade - 18})`;
        ctx.fillRect(x + offset + 2, y + 2, tile - 4, tile - 4);
      }
    }
    return this.finalizeTex(canvas, 4, 4);
  }

  private createPlasterTexture(base: string, shade: string, seed: number): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const rng = makeRng(seed);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = i % 2 === 0 ? shade : 'rgba(255,250,240,0.22)';
      ctx.globalAlpha = 0.08 + rng() * 0.14;
      ctx.fillRect(rng() * 256, rng() * 256, 3 + rng() * 14, 2 + rng() * 10);
    }
    // subtle lower dust weathering from Northern Benin laterite
    ctx.globalAlpha = 1;
    const grad = ctx.createLinearGradient(0, 165, 0, 256);
    grad.addColorStop(0, 'rgba(145,86,52,0)');
    grad.addColorStop(1, 'rgba(145,86,52,0.38)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 165, 256, 91);
    return this.finalizeTex(canvas, 2, 1);
  }

  private createCorrugatedTinTexture(light: string, dark: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    for (let x = 0; x < 256; x += 8) {
      ctx.fillStyle = light;
      ctx.fillRect(x, 0, 4, 256);
      ctx.fillStyle = dark;
      ctx.fillRect(x + 4, 0, 4, 256);
    }
    const rng = makeRng(77);
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = 'rgba(120,70,38,0.18)';
      ctx.fillRect(rng() * 256, rng() * 256, 4 + rng() * 12, 8 + rng() * 24);
    }
    return this.finalizeTex(canvas, 2, 2);
  }

  private createFacadeWindowTexture(wall: string, glass: string, shutter: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, 256, 256);
    const rng = makeRng(99);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = 'rgba(110,88,62,0.09)';
      ctx.fillRect(rng() * 256, rng() * 256, 6, 4);
    }
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const wx = 22 + col * 80;
        const wy = 34 + row * 116;
        // lintel shadow
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(wx - 6, wy - 6, 60, 72);
        // window shutters
        ctx.fillStyle = shutter;
        ctx.fillRect(wx - 10, wy - 2, 9, 60);
        ctx.fillRect(wx + 49, wy - 2, 9, 60);
        // frame & recessed glass
        ctx.fillStyle = '#c8baa2';
        ctx.fillRect(wx - 3, wy - 3, 54, 62);
        ctx.fillStyle = glass;
        ctx.fillRect(wx, wy, 48, 56);
        // reflection sheen
        ctx.fillStyle = 'rgba(190,220,240,0.16)';
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + 24, wy);
        ctx.lineTo(wx + 6, wy + 56);
        ctx.lineTo(wx, wy + 56);
        ctx.closePath();
        ctx.fill();
        // mullions
        ctx.strokeStyle = '#d8d0c0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(wx + 24, wy);
        ctx.lineTo(wx + 24, wy + 56);
        ctx.moveTo(wx, wy + 28);
        ctx.lineTo(wx + 48, wy + 28);
        ctx.stroke();
      }
    }
    return this.finalizeTex(canvas, 1, 1);
  }

  private createWoodTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#7c5333';
    ctx.fillRect(0, 0, 256, 256);
    const rng = makeRng(66);
    for (let y = 0; y < 256; y += 3) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(54,32,16,0.3)' : 'rgba(155,112,72,0.22)';
      ctx.fillRect(0, y, 256, 2);
    }
    return this.finalizeTex(canvas, 1, 1);
  }

  private createFabricTexture(base: string, stripe: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = stripe;
    for (let x = 0; x < 128; x += 16) {
      ctx.fillRect(x, 0, 6, 128);
    }
    return this.finalizeTex(canvas, 2, 2);
  }

  private createWaxPagneTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#1b5e3f';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 32) {
      for (let x = 0; x < 128; x += 32) {
        ctx.fillStyle = '#fcd116';
        ctx.beginPath();
        ctx.moveTo(x + 16, y + 3);
        ctx.lineTo(x + 29, y + 16);
        ctx.lineTo(x + 16, y + 29);
        ctx.lineTo(x + 3, y + 16);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#b83c2a';
        ctx.beginPath();
        ctx.arc(x + 16, y + 16, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return this.finalizeTex(canvas, 2, 2);
  }

  private createContactShadowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0,0,0,0.58)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.24)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  private createDustPuffTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(206,154,112,0.58)');
    grad.addColorStop(0.6, 'rgba(182,126,86,0.28)');
    grad.addColorStop(1, 'rgba(182,126,86,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  public applyWetness(wetness: number): void {
    this.materials.asphalt.roughness = THREE.MathUtils.lerp(0.85, 0.2, wetness);
    this.materials.concrete.roughness = THREE.MathUtils.lerp(0.88, 0.36, wetness);
    this.materials.paving.roughness = THREE.MathUtils.lerp(0.84, 0.32, wetness);
    this.materials.laterite.roughness = THREE.MathUtils.lerp(0.94, 0.56, wetness);
    this.materials.tin.roughness = THREE.MathUtils.lerp(0.45, 0.18, wetness);
  }

  public dispose(): void {
    Object.values(this.textures).forEach((t) => t.dispose());
    Object.values(this.materials).forEach((m) => m.dispose());
  }
}
