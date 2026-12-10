import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import { HALL_CONSTANTS } from './hallDimensions';

export interface StoneMaterialSet {
  limestone: THREE.MeshStandardMaterial;
  flutedShaft: THREE.MeshStandardMaterial;
  darkBasalt: THREE.MeshStandardMaterial;
  carvedCapital: THREE.MeshStandardMaterial;
  carvedReliefJamb: THREE.MeshStandardMaterial;
  cavettoCornice: THREE.MeshStandardMaterial;
  mudbrickWall: THREE.MeshStandardMaterial;
  cedarTimber: THREE.MeshStandardMaterial;
  agedBronze: THREE.MeshStandardMaterial;
  crimsonPorphyry: THREE.MeshStandardMaterial;
  floorStone: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  textures: THREE.Texture[];
  dispose: () => void;
}

function makePrng(seedInit: number) {
  let seed = seedInit;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/**
 * Generates realistic weathered Persepolis ashlar limestone paving textures (1024x1024)
 * with multi-tone sedimentary slabs, recessed sandy mortar seams, calcite mineral veins,
 * iron-oxide patina, and realistic chisel-dressed roughness variation.
 */
export function createAncientLimestonePavingTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Recessed lime-sand mortar bed
  cCtx.fillStyle = '#231f1b';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#f5f5f5';
  rCtx.fillRect(0, 0, size, size);

  const rand = makePrng(48271);

  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    let x = r % 2 === 0 ? 0 : -64;
    while (x < size) {
      const slabW = Math.round(108 + rand() * 96);
      const y = r * rowH;

      const base = 92 + Math.round((rand() - 0.5) * 32);
      const rCol = base + Math.round(rand() * 14);
      const gCol = base + Math.round(rand() * 7);
      const bCol = base - Math.round(rand() * 6);

      // Subtle mineral gradient per slab for natural stone depth
      const slabGrad = cCtx.createLinearGradient(x, y, x + slabW, y + rowH);
      slabGrad.addColorStop(0, `rgb(${rCol + 6}, ${gCol + 5}, ${bCol + 3})`);
      slabGrad.addColorStop(0.55, `rgb(${rCol}, ${gCol}, ${bCol})`);
      slabGrad.addColorStop(1, `rgb(${rCol - 8}, ${gCol - 8}, ${bCol - 7})`);
      cCtx.fillStyle = slabGrad;
      cCtx.fillRect(x + 3, y + 3, slabW - 6, rowH - 6);

      // Hand-dressed bevel highlight + deep joint shadow
      cCtx.strokeStyle = 'rgba(208, 196, 178, 0.24)';
      cCtx.lineWidth = 2;
      cCtx.strokeRect(x + 5, y + 5, slabW - 10, rowH - 10);
      cCtx.strokeStyle = 'rgba(12, 10, 9, 0.55)';
      cCtx.lineWidth = 2;
      cCtx.strokeRect(x + 2, y + 2, slabW - 4, rowH - 4);

      const bumpLum = 158 + Math.round((rand() - 0.5) * 42);
      bCtx.fillStyle = `rgb(${bumpLum}, ${bumpLum}, ${bumpLum})`;
      bCtx.fillRect(x + 3, y + 3, slabW - 6, rowH - 6);

      // Worn semi-honed stone polish vs matte weathered areas
      const roughLum = 128 + Math.round(rand() * 92);
      rCtx.fillStyle = `rgb(${roughLum}, ${roughLum}, ${roughLum})`;
      rCtx.fillRect(x + 3, y + 3, slabW - 6, rowH - 6);

      // Calcite crystal patches & claw-chisel tool marks
      for (let i = 0; i < 110; i++) {
        const px = x + 6 + rand() * Math.max(6, slabW - 12);
        const py = y + 6 + rand() * Math.max(6, rowH - 12);
        const pw = 3 + rand() * 28;
        const ph = 1 + rand() * 2.5;
        const alpha = 0.04 + rand() * 0.09;
        cCtx.fillStyle =
          rand() > 0.45
            ? `rgba(214, 202, 184, ${alpha})`
            : `rgba(18, 15, 13, ${alpha * 1.25})`;
        cCtx.fillRect(px, py, pw, ph);
        bCtx.fillStyle = rand() > 0.5 ? `rgba(205, 205, 205, ${alpha * 2})` : `rgba(60, 60, 60, ${alpha * 2})`;
        bCtx.fillRect(px, py, pw, ph);
      }

      // Fine crystalline calcite hairline veins inside slabs
      if (rand() > 0.35) {
        cCtx.beginPath();
        let vx = x + 8 + rand() * (slabW * 0.4);
        let vy = y + 8 + rand() * (rowH * 0.4);
        cCtx.moveTo(vx, vy);
        for (let k = 0; k < 4; k++) {
          vx += (rand() - 0.15) * 28;
          vy += (rand() - 0.15) * 22;
          cCtx.lineTo(vx, vy);
        }
        cCtx.strokeStyle = 'rgba(225, 218, 205, 0.14)';
        cCtx.lineWidth = 0.9;
        cCtx.stroke();
      }

      x += slabW;
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(16, 17);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(16, 17);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(16, 17);

  return { map, bumpMap, roughnessMap };
}

/**
 * Generates carved Persepolis limestone texture (1024x1024) with fine sedimentary strata,
 * curved Achaemenid chisel marks, mineral fossil inclusions, and pronounced surface grain.
 */
export function createCarvedLimestoneTextures(
  baseRgb: [number, number, number],
  repeat: [number, number] = [2, 2],
  seedInit = 7717,
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const [br, bg, bb] = baseRgb;
  cCtx.fillStyle = `rgb(${br}, ${bg}, ${bb})`;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#828282';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#aeaeae';
  rCtx.fillRect(0, 0, size, size);

  const rand = makePrng(seedInit);

  // Subtle horizontal sedimentary bedding waves
  for (let y = 0; y < size; y += 3) {
    const wave = Math.sin(y * 0.028) * 7;
    const d = Math.round(wave + (rand() - 0.5) * 16);
    cCtx.fillStyle = `rgba(${Math.max(0, br + d)}, ${Math.max(0, bg + d)}, ${Math.max(0, bb + d)}, 0.45)`;
    cCtx.fillRect(0, y, size, 3);
    const bVal = 128 + d * 2;
    bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
    bCtx.fillRect(0, y, size, 3);
  }

  // Dense crystalline mineral mottling & weathered chisel pitting
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1.5 + rand() * 11;
    const h = 1 + rand() * 3.5;
    const light = rand() > 0.5;
    cCtx.fillStyle = light ? 'rgba(232, 222, 206, 0.085)' : 'rgba(14, 12, 11, 0.105)';
    cCtx.fillRect(x, y, w, h);
    bCtx.fillStyle = light ? 'rgba(195, 195, 195, 0.22)' : 'rgba(65, 65, 65, 0.24)';
    bCtx.fillRect(x, y, w, h);
    const rLum = light ? 142 : 212;
    rCtx.fillStyle = `rgba(${rLum}, ${rLum}, ${rLum}, 0.28)`;
    rCtx.fillRect(x, y, w, h);
  }

  // Fine diagonal white-grey calcite crystal veins characteristic of Persepolis grey-buff limestone
  for (let v = 0; v < 46; v++) {
    cCtx.beginPath();
    let vx = rand() * size;
    let vy = rand() * size;
    cCtx.moveTo(vx, vy);
    for (let step = 0; step < 8; step++) {
      vx += 18 + rand() * 30;
      vy += (rand() - 0.35) * 28;
      cCtx.lineTo(vx, vy);
    }
    cCtx.strokeStyle = 'rgba(226, 218, 204, 0.14)';
    cCtx.lineWidth = 1.0 + rand() * 1.4;
    cCtx.stroke();
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat[0], repeat[1]);

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeat[0], repeat[1]);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeat[0], repeat[1]);

  return { map, bumpMap, roughnessMap };
}

/**
 * Generates weathered Achaemenid fluted shaft texture (1024x1024) with 32 crisp flutes,
 * recessed crevice AO darkening inside each flute hollow, 7 drum masonry seams, and age patina.
 */
export function createColumnFluteTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 1024;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = w;
  bCanvas.height = h;
  const bCtx = bCanvas.getContext('2d')!;

  const flutes = 32;
  for (let x = 0; x < w; x++) {
    const phase = (x / w) * flutes * Math.PI;
    const concave = Math.abs(Math.sin(phase));
    const arris = Math.pow(Math.abs(Math.cos(phase)), 3.0);
    const val = Math.round(138 + arris * 42 - concave * 28);
    cCtx.fillStyle = `rgb(${val + 10}, ${val + 4}, ${val - 6})`;
    cCtx.fillRect(x, 0, 1, h);

    const bVal = Math.round(62 + arris * 188);
    bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
    bCtx.fillRect(x, 0, 1, h);
  }

  // Drum masonry joints (7 column drums) with beveled joint shadow
  const drums = 7;
  for (let d = 1; d < drums; d++) {
    const jy = Math.round((d / drums) * h);
    cCtx.fillStyle = 'rgba(20, 17, 14, 0.52)';
    cCtx.fillRect(0, jy - 2, w, 4);
    bCtx.fillStyle = 'rgb(28, 28, 28)';
    bCtx.fillRect(0, jy - 2, w, 5);
  }

  const nextRand = makePrng(1931);
  // Sedimentary mineral mottling + vertical age drip patina
  for (let i = 0; i < 2400; i++) {
    const x = nextRand() * w;
    const y = nextRand() * h;
    const rw = 2 + nextRand() * 14;
    const rh = 2 + nextRand() * 24;
    const a = 0.03 + nextRand() * 0.07;
    cCtx.fillStyle = nextRand() > 0.5 ? `rgba(226, 214, 194, ${a})` : `rgba(22, 18, 15, ${a})`;
    cCtx.fillRect(x, y, rw, rh);
    bCtx.fillStyle = nextRand() > 0.5 ? `rgba(200, 200, 200, ${a * 2})` : `rgba(55, 55, 55, ${a * 2})`;
    bCtx.fillRect(x, y, rw, rh);
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Generates carved Persepolis 12-petal Blue Lotus rosette border & stepped jamb relief texture
 * for the 8 monumental limestone doorways (architecturally documented floral framing).
 */
export function createDoorwayRosetteReliefTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 256;
  const h = 1024;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = w;
  bCanvas.height = h;
  const bCtx = bCanvas.getContext('2d')!;

  cCtx.fillStyle = '#48433e';
  cCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#7c7c7c';
  bCtx.fillRect(0, 0, w, h);

  // Recessed central stone panel & raised outer rosette border frame
  cCtx.fillStyle = '#3d3935';
  cCtx.fillRect(42, 0, w - 84, h);
  bCtx.fillStyle = '#626262';
  bCtx.fillRect(42, 0, w - 84, h);

  cCtx.strokeStyle = 'rgba(182, 170, 152, 0.28)';
  cCtx.lineWidth = 3;
  cCtx.strokeRect(42, 0, w - 84, h);

  const rand = makePrng(8821);
  for (let i = 0; i < 900; i++) {
    const x = rand() * w;
    const y = rand() * h;
    cCtx.fillStyle = rand() > 0.5 ? 'rgba(220,210,192,0.06)' : 'rgba(15,13,12,0.08)';
    cCtx.fillRect(x, y, 2 + rand() * 8, 2);
  }

  // Repeat 12-petal Achaemenid Blue Lotus & stone rosettes along left & right vertical jamb borders
  const stepY = 64;
  for (let y = 32; y < h; y += stepY) {
    [21, w - 21].forEach((cx) => {
      cCtx.strokeStyle = 'rgba(20, 18, 16, 0.50)';
      cCtx.lineWidth = 1.5;
      cCtx.beginPath();
      cCtx.arc(cx, y, 14, 0, Math.PI * 2);
      cCtx.stroke();

      bCtx.fillStyle = '#484848';
      bCtx.beginPath();
      bCtx.arc(cx, y, 15, 0, Math.PI * 2);
      bCtx.fill();

      for (let p = 0; p < 12; p++) {
        const ang = (p / 12) * Math.PI * 2;
        const px = cx + Math.cos(ang) * 8.5;
        const py = y + Math.sin(ang) * 8.5;
        cCtx.fillStyle = 'rgba(13, 148, 136, 0.78)';
        cCtx.beginPath();
        cCtx.arc(px, py, 2.5, 0, Math.PI * 2);
        cCtx.fill();

        bCtx.fillStyle = '#d0d0d0';
        bCtx.beginPath();
        bCtx.arc(px, py, 2.5, 0, Math.PI * 2);
        bCtx.fill();
      }

      cCtx.fillStyle = '#158e83';
      cCtx.beginPath();
      cCtx.arc(cx, y, 4.0, 0, Math.PI * 2);
      cCtx.fill();
      cCtx.strokeStyle = 'rgba(232, 224, 210, 0.72)';
      cCtx.lineWidth = 1.0;
      cCtx.stroke();

      bCtx.fillStyle = '#eaeaea';
      bCtx.beginPath();
      bCtx.arc(cx, y, 3.8, 0, Math.PI * 2);
      bCtx.fill();
    });
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Generates fluted reed-leaf cavetto cornice texture for Persepolis doorway lintel crowns
 * with surviving ancient turquoise & ochre glaze traces.
 */
export function createCavettoCorniceTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 128;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = w;
  bCanvas.height = h;
  const bCtx = bCanvas.getContext('2d')!;

  cCtx.fillStyle = '#5a534b';
  cCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#7a7a7a';
  bCtx.fillRect(0, 0, w, h);

  const reeds = 24;
  const rw = w / reeds;
  for (let i = 0; i < reeds; i++) {
    const rx = i * rw;
    cCtx.fillStyle =
      i % 2 === 0 ? 'rgba(13, 148, 136, 0.42)' : 'rgba(202, 178, 132, 0.34)';
    cCtx.fillRect(rx + 3, 10, rw - 6, h - 22);
    cCtx.strokeStyle = 'rgba(20, 18, 16, 0.46)';
    cCtx.lineWidth = 2;
    cCtx.strokeRect(rx + 3, 10, rw - 6, h - 22);

    bCtx.fillStyle = '#dcdcdc';
    bCtx.fillRect(rx + 4, 12, rw - 8, h - 26);
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Generates seasoned Lebanese cedar timber textures (1024x512) with natural growth rings,
 * heartwood knots, and longitudinal grain splits for Persepolis ceiling girders and coffers.
 */
export function createCedarTimberTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = w;
  bCanvas.height = h;
  const bCtx = bCanvas.getContext('2d')!;

  cCtx.fillStyle = '#5a3c26';
  cCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  const rand = makePrng(9281);

  for (let y = 0; y < h; y += 2) {
    const wave = Math.sin(y * 0.06) * 8;
    const shift = Math.round(wave + (rand() - 0.5) * 24);
    cCtx.fillStyle = `rgb(${94 + shift}, ${63 + Math.round(shift * 0.7)}, ${40 + Math.round(shift * 0.4)})`;
    cCtx.fillRect(0, y, w, 2);

    const b = 122 + shift * 2;
    bCtx.fillStyle = `rgb(${b}, ${b}, ${b})`;
    bCtx.fillRect(0, y, w, 2);
  }

  // Organic wood knots
  for (let k = 0; k < 6; k++) {
    const kx = 80 + rand() * (w - 160);
    const ky = 40 + rand() * (h - 80);
    const kr = 12 + rand() * 18;
    const kGrad = cCtx.createRadialGradient(kx, ky, 2, kx, ky, kr);
    kGrad.addColorStop(0, 'rgba(30, 18, 10, 0.72)');
    kGrad.addColorStop(0.6, 'rgba(72, 46, 28, 0.35)');
    kGrad.addColorStop(1, 'rgba(90, 60, 38, 0)');
    cCtx.fillStyle = kGrad;
    cCtx.beginPath();
    cCtx.ellipse(kx, ky, kr * 2.2, kr, 0, 0, Math.PI * 2);
    cCtx.fill();
  }

  for (let i = 0; i < 650; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const len = 36 + rand() * 210;
    cCtx.fillStyle = rand() > 0.5 ? 'rgba(14, 8, 4, 0.36)' : 'rgba(132, 96, 62, 0.20)';
    cCtx.fillRect(x, y, len, 1.8);
    bCtx.fillStyle = rand() > 0.5 ? 'rgba(42, 42, 42, 0.38)' : 'rgba(182, 182, 182, 0.25)';
    bCtx.fillRect(x, y, len, 1.8);
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1);

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1);

  return { map, bumpMap };
}

/**
 * Generates authentic Persepolis kahgel (straw-and-earth plaster) mudbrick wall textures (1024x1024)
 * with masonry block variation, golden chopped straw chaff, and weathered plaster relief.
 */
export function createMudbrickWallTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  ctx.fillStyle = '#635344';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#848484';
  bCtx.fillRect(0, 0, size, size);

  const rand = makePrng(31337);

  for (let y = 0; y < size; y += 64) {
    ctx.fillStyle = 'rgba(24, 18, 14, 0.22)';
    ctx.fillRect(0, y, size, 3);
    bCtx.fillStyle = '#525252';
    bCtx.fillRect(0, y, size, 3);

    for (let x = y % 128 === 0 ? 0 : 64; x < size; x += 128) {
      const shade = Math.round((rand() - 0.5) * 20);
      ctx.fillStyle = `rgba(${100 + shade}, ${84 + shade}, ${68 + shade}, 0.45)`;
      ctx.fillRect(x + 3, y + 4, 122, 56);

      const bVal = 132 + shade * 2;
      bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      bCtx.fillRect(x + 3, y + 4, 122, 56);
    }
  }

  // Hand-troweled kahgel plaster mottling
  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const a = 0.035 + rand() * 0.06;
    ctx.fillStyle = rand() > 0.5 ? `rgba(222, 198, 166, ${a})` : `rgba(18, 14, 11, ${a})`;
    ctx.fillRect(x, y, 2 + rand() * 14, 2);
    bCtx.fillStyle = rand() > 0.5 ? 'rgba(175, 175, 175, 0.18)' : 'rgba(72, 72, 72, 0.18)';
    bCtx.fillRect(x, y, 2 + rand() * 10, 2);
  }

  // Visible golden straw-chaff fibers pressed into kahgel clay plaster
  for (let s = 0; s < 540; s++) {
    const sx = rand() * size;
    const sy = rand() * size;
    const ang = (rand() - 0.5) * 1.4;
    const len = 6 + rand() * 16;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(218, 188, 122, 0.28)';
    ctx.fillRect(-len * 0.5, -0.8, len, 1.6);
    ctx.restore();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 3);

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 3);

  return { map, bumpMap };
}

/**
 * Soft radial contact ambient occlusion sprite texture placed directly under every plinth/brazier
 * so architectural stonework feels firmly grounded to the paving slabs.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(10, 9, 8, 0.72)');
  grad.addColorStop(0.55, 'rgba(12, 10, 9, 0.42)');
  grad.addColorStop(1.0, 'rgba(12, 10, 9, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStoneAndTimberMaterials(maxAniso: number): StoneMaterialSet {
  const floorTex = createAncientLimestonePavingTextures();
  const fluteTex = createColumnFluteTextures();
  const cedarTex = createCedarTimberTextures();
  const mudTex = createMudbrickWallTextures();
  const darkStoneTex = createCarvedLimestoneTextures([64, 59, 54], [2, 2], 5101);
  const lightStoneTex = createCarvedLimestoneTextures([162, 150, 134], [2, 2], 6203);
  const capitalStoneTex = createCarvedLimestoneTextures([152, 141, 126], [3, 3], 7309);
  const jambReliefTex = createDoorwayRosetteReliefTextures();
  const cavettoTex = createCavettoCorniceTextures();
  const contactTex = createContactShadowTexture();

  [
    floorTex.map,
    fluteTex.map,
    cedarTex.map,
    mudTex.map,
    darkStoneTex.map,
    lightStoneTex.map,
    capitalStoneTex.map,
    jambReliefTex.map,
    cavettoTex.map,
  ].forEach((t) => {
    t.anisotropy = maxAniso;
  });

  const limestone = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: lightStoneTex.map,
    bumpMap: lightStoneTex.bumpMap,
    bumpScale: 0.062,
    roughnessMap: lightStoneTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.04,
    envMapIntensity: 0.7,
  });

  const flutedShaft = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: fluteTex.map,
    bumpMap: fluteTex.bumpMap,
    bumpScale: 0.088,
    roughness: 0.72,
    metalness: 0.04,
    envMapIntensity: 0.72,
  });

  const darkBasalt = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: darkStoneTex.map,
    bumpMap: darkStoneTex.bumpMap,
    bumpScale: 0.068,
    roughnessMap: darkStoneTex.roughnessMap,
    roughness: 0.64,
    metalness: 0.06,
    envMapIntensity: 0.78,
  });

  const carvedCapital = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: capitalStoneTex.map,
    bumpMap: capitalStoneTex.bumpMap,
    bumpScale: 0.066,
    roughnessMap: capitalStoneTex.roughnessMap,
    roughness: 0.68,
    metalness: 0.05,
    envMapIntensity: 0.75,
  });

  const carvedReliefJamb = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: jambReliefTex.map,
    bumpMap: jambReliefTex.bumpMap,
    bumpScale: 0.075,
    roughness: 0.64,
    metalness: 0.07,
    envMapIntensity: 0.78,
  });

  const cavettoCornice = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: cavettoTex.map,
    bumpMap: cavettoTex.bumpMap,
    bumpScale: 0.062,
    roughness: 0.68,
    metalness: 0.05,
    envMapIntensity: 0.72,
  });

  const mudbrickWall = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: mudTex.map,
    bumpMap: mudTex.bumpMap,
    bumpScale: 0.068,
    roughness: 0.90,
    metalness: 0.02,
    envMapIntensity: 0.42,
  });

  const cedarTimber = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: cedarTex.map,
    bumpMap: cedarTex.bumpMap,
    bumpScale: 0.072,
    roughness: 0.76,
    metalness: 0.04,
    envMapIntensity: 0.54,
  });

  const agedBronze = new THREE.MeshStandardMaterial({
    color: 0x9b7a4b,
    bumpMap: darkStoneTex.bumpMap,
    bumpScale: 0.014,
    roughness: 0.34,
    metalness: 0.80,
    envMapIntensity: 0.95,
  });

  // Symbolic carved red porphyry inlaid cleanly in threshold floor border (zero gore)
  const crimsonPorphyry = new THREE.MeshStandardMaterial({
    color: 0x5c1a1f,
    bumpMap: darkStoneTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.58,
    metalness: 0.06,
    emissive: new THREE.Color(0x1f0507),
    emissiveIntensity: 0.22,
    envMapIntensity: 0.65,
  });

  const floorStone = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: floorTex.map,
    bumpMap: floorTex.bumpMap,
    bumpScale: 0.06,
    roughnessMap: floorTex.roughnessMap,
    roughness: 0.85,
    metalness: 0.03,
    envMapIntensity: 0.50,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: contactTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });

  const textures: THREE.Texture[] = [
    floorTex.map,
    floorTex.bumpMap,
    floorTex.roughnessMap,
    fluteTex.map,
    fluteTex.bumpMap,
    cedarTex.map,
    cedarTex.bumpMap,
    mudTex.map,
    mudTex.bumpMap,
    darkStoneTex.map,
    darkStoneTex.bumpMap,
    darkStoneTex.roughnessMap,
    lightStoneTex.map,
    lightStoneTex.bumpMap,
    lightStoneTex.roughnessMap,
    capitalStoneTex.map,
    capitalStoneTex.bumpMap,
    capitalStoneTex.roughnessMap,
    jambReliefTex.map,
    jambReliefTex.bumpMap,
    cavettoTex.map,
    cavettoTex.bumpMap,
    contactTex,
  ];

  return {
    limestone,
    flutedShaft,
    darkBasalt,
    carvedCapital,
    carvedReliefJamb,
    cavettoCornice,
    mudbrickWall,
    cedarTimber,
    agedBronze,
    crimsonPorphyry,
    floorStone,
    contactShadow,
    textures,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      [
        limestone,
        flutedShaft,
        darkBasalt,
        carvedCapital,
        carvedReliefJamb,
        cavettoCornice,
        mudbrickWall,
        cedarTimber,
        agedBronze,
        crimsonPorphyry,
        floorStone,
        contactShadow,
      ].forEach((m) => m.dispose());
    },
  };
}

export interface ColumnAnatomyGeometries {
  plinth: THREE.BufferGeometry;
  bellAndTorus: THREE.BufferGeometry;
  flutedShaft: THREE.BufferGeometry;
  floralVolutes: THREE.BufferGeometry;
  doubleBullCapital: THREE.BufferGeometry;
  guardianBullColossus: THREE.BufferGeometry;
  dispose: () => void;
}

/**
 * Normalizes a BufferGeometry into non-indexed form preserving `position`, `normal`, and `uv`
 * so BufferGeometryUtils.mergeGeometries retains proper stone texture mapping across every sculptural part.
 */
function prepPart(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo.clone();
  nonIndexed.computeVertexNormals();
  const posAttr = nonIndexed.getAttribute('position');
  if (!nonIndexed.getAttribute('uv') && posAttr) {
    const uvs = new Float32Array(posAttr.count * 2);
    for (let i = 0; i < posAttr.count; i++) {
      uvs[i * 2] = posAttr.getX(i) * 0.5;
      uvs[i * 2 + 1] = posAttr.getY(i) * 0.5;
    }
    nonIndexed.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  return nonIndexed;
}

/**
 * Creates a sculpted Achaemenid S-scroll spiral volute relief plate via ExtrudeGeometry.
 */
function createVoluteScrollShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.34, -0.42);
  s.bezierCurveTo(-0.56, -0.40, -0.58, -0.08, -0.34, -0.06);
  s.bezierCurveTo(-0.18, -0.04, -0.18, 0.04, -0.34, 0.06);
  s.bezierCurveTo(-0.58, 0.08, -0.56, 0.40, -0.34, 0.42);
  s.lineTo(0.34, 0.42);
  s.bezierCurveTo(0.56, 0.40, 0.58, 0.08, 0.34, 0.06);
  s.bezierCurveTo(0.18, 0.04, 0.18, -0.04, 0.34, -0.06);
  s.bezierCurveTo(0.58, -0.08, 0.56, -0.40, 0.34, -0.42);
  s.closePath();
  return s;
}

/**
 * Creates a sculpted Achaemenid bull head + curved cheek/brow silhouette via ExtrudeGeometry
 * (much more sculptural and authentic than a bare cube head).
 */
function createBullHeadProfileShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.22, -0.22); // throat under chin
  s.lineTo(0.10, -0.22);  // lower jaw
  s.bezierCurveTo(0.28, -0.20, 0.42, -0.11, 0.44, -0.02); // muzzle underside -> nostril
  s.bezierCurveTo(0.45, 0.06, 0.36, 0.12, 0.20, 0.16); // nasal bridge
  s.bezierCurveTo(0.10, 0.24, -0.04, 0.27, -0.18, 0.23); // strong brow ridge & crown
  s.lineTo(-0.26, 0.10); // nape
  s.closePath();
  return s;
}

/**
 * Builds the detailed anatomical 6-tier Persepolis Column + Double-Bull Protome Capital
 * reaching ~14.0m documented interior column height (Hall of the Hundred Columns):
 * 1. Stepped square plinth with chamfered upper collar
 * 2. Campaniform lotus-petal carved bell base + multi-reeded discoid torus
 * 3. 32-flute cylindrical shaft (80 radial segments for crisp non-aliased arrises)
 * 4. Astragal bead ring, 16-petal flaring palmiform bell, and 4-sided spiral double-volute collar
 * 5. Anatomically sculpted opposing kneeling double-bull protomes with beaded chest collar & lyre horns
 * 6. Monolithic Guardian Bull Colossus flanking the Northern Portico Anta walls
 */
export function createColumnAnatomyGeometries(): ColumnAnatomyGeometries {
  // 1. Stepped square plinth (y = 0 -> 0.56m) with beveled upper transition
  const lowerPlinth = new THREE.BoxGeometry(1.80, 0.30, 1.80);
  lowerPlinth.translate(0, 0.15, 0);
  const upperPlinth = new THREE.BoxGeometry(1.54, 0.22, 1.54);
  upperPlinth.translate(0, 0.41, 0);
  const plinthChamfer = new THREE.CylinderGeometry(0.75, 0.86, 0.08, 4);
  plinthChamfer.rotateY(Math.PI * 0.25);
  plinthChamfer.translate(0, 0.54, 0);

  const plinth = BufferGeometryUtils.mergeGeometries([
    prepPart(lowerPlinth),
    prepPart(upperPlinth),
    prepPart(plinthChamfer),
  ]);
  lowerPlinth.dispose();
  upperPlinth.dispose();
  plinthChamfer.dispose();

  // 2. Campaniform Lotus-Petal Bell Base + Reeded Discoid Torus (y = 0.56 -> 1.68m)
  const bellPts = [
    new THREE.Vector2(0.76, 0.56),
    new THREE.Vector2(0.75, 0.66),
    new THREE.Vector2(0.70, 0.84),
    new THREE.Vector2(0.63, 1.04),
    new THREE.Vector2(0.58, 1.24),
    new THREE.Vector2(0.54, 1.36),
    // Discoid torus with subtle carved horizontal reed ribs
    new THREE.Vector2(0.65, 1.42),
    new THREE.Vector2(0.69, 1.47),
    new THREE.Vector2(0.67, 1.51),
    new THREE.Vector2(0.70, 1.55),
    new THREE.Vector2(0.67, 1.60),
    new THREE.Vector2(0.57, 1.68),
  ];
  const bellRaw = new THREE.LatheGeometry(bellPts, 60);
  const bPos = bellRaw.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const y = bPos.getY(i);
    const z = bPos.getZ(i);
    if (y > 0.60 && y < 1.36) {
      const ang = Math.atan2(z, x);
      // 20 sculpted drooping Achaemenid lotus petals with raised central midribs
      const petal = Math.pow(Math.abs(Math.cos(ang * 10)), 0.7) * 0.036;
      const midrib = Math.pow(Math.max(0, Math.cos(ang * 20)), 6.0) * 0.012;
      const scale = 1.0 + petal + midrib;
      bPos.setX(i, x * scale);
      bPos.setZ(i, z * scale);
    }
  }
  bellRaw.computeVertexNormals();
  const bellAndTorus = bellRaw;

  // 3. Tall Cylindrical 32-Flute Shaft (y = 1.68 -> 10.70m, 80 radial segments for crisp flutes)
  const shaftRaw = new THREE.CylinderGeometry(
    HALL_CONSTANTS.COL_SHAFT_RADIUS_TOP,
    HALL_CONSTANTS.COL_SHAFT_RADIUS_BOTTOM,
    HALL_CONSTANTS.COL_SHAFT_H,
    80,
    12,
  );
  const sPos = shaftRaw.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const z = sPos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.1) {
      const ang = Math.atan2(z, x);
      // 32 sharp-arrised shallow concave flutes (true Persepolis fluting profile)
      const fluteWave = -Math.abs(Math.sin(ang * 16)) * 0.022 + 0.008;
      const factor = (r + fluteWave) / r;
      sPos.setX(i, x * factor);
      sPos.setZ(i, z * factor);
    }
  }
  shaftRaw.translate(0, 1.68 + HALL_CONSTANTS.COL_SHAFT_H * 0.5, 0);
  shaftRaw.computeVertexNormals();
  const flutedShaft = shaftRaw;

  // 4. Astragal Molding + 16-Petal Palmiform Bell + 4-Sided Spiral Double-Volute Block (y = 10.70 -> 12.60m)
  const voluteParts: THREE.BufferGeometry[] = [];

  const astragal = new THREE.TorusGeometry(0.52, 0.045, 10, 32);
  astragal.rotateX(Math.PI * 0.5);
  astragal.translate(0, 10.72, 0);
  voluteParts.push(prepPart(astragal));
  astragal.dispose();

  const floralPts = [
    new THREE.Vector2(0.49, 10.74),
    new THREE.Vector2(0.53, 10.90),
    new THREE.Vector2(0.66, 11.16),
    new THREE.Vector2(0.79, 11.44),
    new THREE.Vector2(0.74, 11.62),
    new THREE.Vector2(0.57, 11.75),
  ];
  const floralLathe = new THREE.LatheGeometry(floralPts, 48);
  const fPos = floralLathe.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    const y = fPos.getY(i);
    const z = fPos.getZ(i);
    if (y > 10.80 && y < 11.68) {
      const ang = Math.atan2(z, x);
      const petal = 1.0 + Math.abs(Math.cos(ang * 8)) * 0.045;
      fPos.setX(i, x * petal);
      fPos.setZ(i, z * petal);
    }
  }
  voluteParts.push(prepPart(floralLathe));
  floralLathe.dispose();

  // Octagonal chamfered stone core beneath double-volutes
  const voluteCore = new THREE.CylinderGeometry(0.56, 0.56, 0.88, 8);
  voluteCore.rotateY(Math.PI / 8);
  voluteCore.translate(0, 12.18, 0);
  voluteParts.push(prepPart(voluteCore));
  voluteCore.dispose();

  // Four sculpted S-volute relief faces (ExtrudeGeometry) + corner spiral bosses
  const voluteShape = createVoluteScrollShape();
  const volutePlateGeo = new THREE.ExtrudeGeometry(voluteShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 16,
  });
  volutePlateGeo.translate(0, 0, -0.07);

  [
    { x: 0, z: 0.45, ry: 0 },
    { x: 0, z: -0.45, ry: Math.PI },
    { x: 0.45, z: 0, ry: Math.PI * 0.5 },
    { x: -0.45, z: 0, ry: -Math.PI * 0.5 },
  ].forEach(({ x, z, ry }) => {
    const p = volutePlateGeo.clone();
    p.rotateY(ry);
    p.translate(x, 12.18, z);
    voluteParts.push(prepPart(p));
    p.dispose();
  });
  volutePlateGeo.dispose();

  // Volute eye bosses (8 spiral centers)
  const bossGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.96, 14);
  bossGeo.rotateZ(Math.PI * 0.5);
  [
    [0, 12.42, 0.48],
    [0, 12.42, -0.48],
    [0, 11.96, 0.48],
    [0, 11.96, -0.48],
  ].forEach(([bx, by, bz]) => {
    const b = bossGeo.clone();
    b.translate(bx, by, bz);
    voluteParts.push(prepPart(b));
    b.dispose();
  });
  bossGeo.dispose();

  const floralVolutes = BufferGeometryUtils.mergeGeometries(voluteParts);
  voluteParts.forEach((p) => p.dispose());

  // 5. Anatomically Sculpted Opposing Double-Bull Protome Capital (y = 12.60 -> 14.0m)
  const bullParts: THREE.BufferGeometry[] = [];

  // Central carved stone saddle cradle (concave seat between back-to-back bulls)
  const saddleBase = new THREE.BoxGeometry(1.04, 0.48, 0.90);
  saddleBase.translate(0, 12.84, 0);
  const saddleWallL = new THREE.BoxGeometry(0.18, 0.34, 0.92);
  saddleWallL.translate(-0.46, 13.18, 0);
  const saddleWallR = new THREE.BoxGeometry(0.18, 0.34, 0.92);
  saddleWallR.translate(0.46, 13.18, 0);
  [saddleBase, saddleWallL, saddleWallR].forEach((g) => {
    bullParts.push(prepPart(g));
    g.dispose();
  });

  const bullHeadGeo = new THREE.ExtrudeGeometry(createBullHeadProfileShape(), {
    depth: 0.40,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 3,
    curveSegments: 16,
  });
  bullHeadGeo.translate(0, 0, -0.20);

  [-1, 1].forEach((dir) => {
    // Broad sculpted chest & rounded shoulder mass
    const chest = new THREE.SphereGeometry(0.48, 20, 14);
    chest.scale(1.16, 0.94, 0.90);
    chest.translate(dir * 0.62, 13.06, 0);
    bullParts.push(prepPart(chest));
    chest.dispose();

    // Sculpted Achaemenid ornamental collar / beaded neck garland
    const collar = new THREE.TorusGeometry(0.42, 0.055, 10, 20);
    collar.rotateY(Math.PI * 0.5);
    collar.rotateZ(-dir * 0.45);
    collar.translate(dir * 0.84, 13.18, 0);
    bullParts.push(prepPart(collar));
    collar.dispose();

    // Kneeling folded forelegs (upper forearm + carved knee boss + tucked lower leg & hoof)
    [-0.22, 0.22].forEach((zLeg) => {
      const upperLeg = new THREE.CylinderGeometry(0.12, 0.14, 0.42, 10);
      upperLeg.rotateZ(dir * 0.85);
      upperLeg.translate(dir * 0.78, 12.78, zLeg);
      const kneeBoss = new THREE.SphereGeometry(0.13, 10, 8);
      kneeBoss.translate(dir * 0.96, 12.69, zLeg);
      const lowerLeg = new THREE.CylinderGeometry(0.09, 0.11, 0.36, 10);
      lowerLeg.rotateZ(Math.PI * 0.5);
      lowerLeg.translate(dir * 0.74, 12.66, zLeg);
      [upperLeg, kneeBoss, lowerLeg].forEach((g) => {
        bullParts.push(prepPart(g));
        g.dispose();
      });
    });

    // Arched muscular neck + dewlap ridge
    const neck = new THREE.CylinderGeometry(0.28, 0.40, 0.68, 16);
    neck.rotateZ(-dir * 0.44);
    neck.translate(dir * 0.95, 13.38, 0);
    bullParts.push(prepPart(neck));
    neck.dispose();

    // Sculpted ExtrudeGeometry Bull Head (profile mirrored cleanly for +/- X)
    const head = bullHeadGeo.clone();
    if (dir < 0) {
      head.rotateY(Math.PI);
    }
    head.rotateZ(-dir * 0.28);
    head.translate(dir * 1.18, 13.66, 0);
    bullParts.push(prepPart(head));
    head.dispose();

    // Sweeping forward-curved lyre horns, eye bosses, and pointed ears
    [-1, 1].forEach((zSide) => {
      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dir * 1.14, 13.79, zSide * 0.18),
        new THREE.Vector3(dir * 1.24, 13.95, zSide * 0.29),
        new THREE.Vector3(dir * 1.12, 14.09, zSide * 0.24),
        new THREE.Vector3(dir * 0.92, 14.07, zSide * 0.15),
      ]);
      const hornGeo = new THREE.TubeGeometry(hornCurve, 14, 0.052, 8, false);
      bullParts.push(prepPart(hornGeo));
      hornGeo.dispose();

      // Sculpted eye & brow boss
      const eyeBoss = new THREE.SphereGeometry(0.065, 10, 8);
      eyeBoss.scale(1.2, 0.85, 0.75);
      eyeBoss.translate(dir * 1.24, 13.70, zSide * 0.20);
      bullParts.push(prepPart(eyeBoss));
      eyeBoss.dispose();

      // Swept-back pointed ear
      const ear = new THREE.ConeGeometry(0.065, 0.21, 8);
      ear.rotateX(zSide * 0.92);
      ear.rotateZ(dir * 0.36);
      ear.translate(dir * 1.07, 13.75, zSide * 0.27);
      bullParts.push(prepPart(ear));
      ear.dispose();
    });
  });
  bullHeadGeo.dispose();

  const doubleBullCapital = BufferGeometryUtils.mergeGeometries(bullParts);
  bullParts.forEach((p) => p.dispose());

  // 6. Sculpted Monolithic Guardian Bull Colossus flanking the Northern Portico Anta Walls
  const colossusParts: THREE.BufferGeometry[] = [];
  const colPlinth = new THREE.BoxGeometry(1.86, 0.68, 4.35);
  colPlinth.translate(0, 0.34, 0);
  const colBody = new THREE.CylinderGeometry(0.76, 0.82, 2.95, 16);
  colBody.rotateX(Math.PI * 0.5);
  colBody.scale(0.95, 1.32, 1.0);
  colBody.translate(0, 1.98, -0.35);
  const colChest = new THREE.SphereGeometry(0.92, 18, 14);
  colChest.scale(0.86, 1.18, 1.08);
  colChest.translate(0, 2.18, 1.16);
  const colCollar = new THREE.TorusGeometry(0.72, 0.09, 10, 20);
  colCollar.rotateX(0.65);
  colCollar.translate(0, 2.58, 1.38);
  const colNeck = new THREE.CylinderGeometry(0.46, 0.68, 1.38, 16);
  colNeck.rotateX(0.32);
  colNeck.translate(0, 2.98, 1.56);

  // Sculpted Colossus Head using ExtrudeGeometry facing +Z
  const colHead = new THREE.ExtrudeGeometry(createBullHeadProfileShape(), {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 3,
    curveSegments: 16,
  });
  colHead.translate(0, 0, -0.36);
  colHead.rotateY(-Math.PI * 0.5);
  colHead.scale(1.65, 1.65, 1.65);
  colHead.rotateX(0.32);
  colHead.translate(0, 3.48, 2.02);

  [colPlinth, colBody, colChest, colCollar, colNeck, colHead].forEach((g) => {
    colossusParts.push(prepPart(g));
    g.dispose();
  });

  [-1, 1].forEach((xSide) => {
    const legFront = new THREE.CylinderGeometry(0.21, 0.25, 1.48, 12);
    legFront.translate(xSide * 0.45, 0.96, 1.14);
    const legRear = new THREE.CylinderGeometry(0.22, 0.26, 1.45, 12);
    legRear.translate(xSide * 0.45, 0.94, -1.28);
    const hornC = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xSide * 0.34, 3.76, 1.94),
      new THREE.Vector3(xSide * 0.58, 4.08, 2.18),
      new THREE.Vector3(xSide * 0.44, 4.28, 1.88),
    ]);
    const hGeo = new THREE.TubeGeometry(hornC, 12, 0.085, 8, false);
    const earGeo = new THREE.ConeGeometry(0.11, 0.34, 8);
    earGeo.rotateZ(-xSide * 0.85);
    earGeo.translate(xSide * 0.52, 3.70, 1.84);
    [legFront, legRear, hGeo, earGeo].forEach((g) => {
      colossusParts.push(prepPart(g));
      g.dispose();
    });
  });

  const guardianBullColossus = BufferGeometryUtils.mergeGeometries(colossusParts);
  colossusParts.forEach((p) => p.dispose());

  return {
    plinth,
    bellAndTorus,
    flutedShaft,
    floralVolutes,
    doubleBullCapital,
    guardianBullColossus,
    dispose: () => {
      plinth.dispose();
      bellAndTorus.dispose();
      flutedShaft.dispose();
      floralVolutes.dispose();
      doubleBullCapital.dispose();
      guardianBullColossus.dispose();
    },
  };
}
