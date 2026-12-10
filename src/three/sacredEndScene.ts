import * as THREE from 'three';
import type { WindState } from './windController';
import {
  createDerafshKavianiTexture,
  createLinenWeaveBumpTexture,
} from './bannerSystem';
import { createCarvedLimestoneTextures } from './columnAnatomy';
import { createBlueLotusMedallionTexture } from './monumentModel';

type WindUniformShader = {
  uniforms: Record<string, THREE.IUniform>;
};

export interface SacredEndSceneBundle {
  group: THREE.Group;
  update: (
    elapsed: number,
    dt: number,
    wind: WindState,
    dawnLevel: number,
    prefersReducedMotion: boolean,
  ) => void;
  dispose: () => void;
}

/**
 * Generates a fine hammered bronze / goldsmith repoussé bump texture so metal urns,
 * poles, and ceremonial emblems catch crisp micro-specular highlights rather than looking flat.
 */
function createHammeredMetalBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  let seed = 9137;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Subtle hand-hammered repoussé dimples
  for (let i = 0; i < 680; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 14;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    const edge = Math.round(145 + rand() * 32);
    const center = Math.round(92 + rand() * 24);
    grad.addColorStop(0, `rgb(${center}, ${center}, ${center})`);
    grad.addColorStop(0.75, `rgb(${edge}, ${edge}, ${edge})`);
    grad.addColorStop(1, 'rgba(128, 128, 128, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine horizontal lathe burnishing lines
  for (let y = 0; y < size; y += 2) {
    const a = 0.04 + rand() * 0.08;
    ctx.fillStyle = rand() > 0.5 ? `rgba(215, 215, 215, ${a})` : `rgba(45, 45, 45, ${a})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createSunCoronaTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size * 0.5;
  const cy = size * 0.5;
  const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.5);
  grad.addColorStop(0.0, 'rgba(255, 224, 148, 0.92)');
  grad.addColorStop(0.24, 'rgba(244, 168, 62, 0.62)');
  grad.addColorStop(0.55, 'rgba(218, 108, 28, 0.22)');
  grad.addColorStop(1.0, 'rgba(180, 68, 18, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Warm solar rays inside sprite halo
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 20; i++) {
    ctx.rotate((Math.PI * 2) / 20);
    const rayGrad = ctx.createLinearGradient(0, 0, 0, size * 0.49);
    rayGrad.addColorStop(0, 'rgba(255, 210, 120, 0.28)');
    rayGrad.addColorStop(1, 'rgba(235, 140, 48, 0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(0, size * 0.49);
    ctx.lineTo(4, 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Loads Pic 2 (/assets/aistudio/zen_i1cf7MPfp7_465988d0.png — intricate feathered golden Faravahar)
 * into a transparent chroma-keyed CanvasTexture with feathered gold alpha so it forms an actual solid
 * pierced metallic relief symbol on top of the gate (zero white rectangle).
 */
function createPic2FaravaharSymbolTexture(onReady?: () => void): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Immediate rich Blue-Lotus Turquoise vector silhouette until Pic 2 image finishes decoding
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w * 0.5, h * 0.54);
  const grad = ctx.createLinearGradient(0, -180, 0, 140);
  grad.addColorStop(0, '#12c4b0');
  grad.addColorStop(1, '#007d6e');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#03423b';
  ctx.lineWidth = 4;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.scale(s, 1);
    ctx.beginPath();
    ctx.moveTo(45, -40);
    ctx.lineTo(420, -40);
    ctx.quadraticCurveTo(380, 40, 260, 58);
    ctx.lineTo(45, 42);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#009988';
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      const data = imgData.data;

      // Chroma-key white/grey backdrop cleanly and tint the Faravahar into luminous Blue-Lotus Turquoise (#009988)
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const chroma = maxC - minC;

        if (minC > 218 && chroma < 28) {
          data[i + 3] = 0;
        } else {
          if (minC > 185 && chroma < 40) {
            const t = 1 - (minC - 185) / 35;
            data[i + 3] = Math.round(THREE.MathUtils.clamp(t, 0, 1) * 255);
          }
          // Map gold luminance onto Blue-Lotus Turquoise (#009988 / #0ebfa9 highlights, #03453d feather grooves)
          const lum = THREE.MathUtils.clamp((r * 0.35 + g * 0.50 + b * 0.15) / 255, 0, 1);
          const tone = Math.pow(lum, 0.85);
          data[i] = Math.round(THREE.MathUtils.lerp(2, 18, tone));
          data[i + 1] = Math.round(THREE.MathUtils.lerp(66, 184, tone));
          data[i + 2] = Math.round(THREE.MathUtils.lerp(58, 164, tone));
        }
      }

      ctx.putImageData(imgData, 0, 0);
      tex.needsUpdate = true;
      onReady?.();
    };
    img.src = '/assets/aistudio/zen_i1cf7MPfp7_465988d0.png';
  }

  return tex;
}

/**
 * Generates an actual pierced golden Lion & Sun (شیر و خورشید — Pic 5) heraldic emblem
 * on a transparent background (ZERO tricolor flag behind it and ZERO center ferrule dot):
 * crowned Kiani crown above, radiant rising sun, crowned lion holding shamshir, and tied oak/olive wreath.
 */
function createPiercedLionAndSunSymbolTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.52;
  const goldGrad = ctx.createLinearGradient(cx - 280, cy - 320, cx + 280, cy + 320);
  goldGrad.addColorStop(0.0, '#14c9b4');
  goldGrad.addColorStop(0.48, '#009988');
  goldGrad.addColorStop(1.0, '#007366');

  const ink = '#033c36';

  // 1. Oak & Olive Wreath framing the emblem + Ribbon Bow at bottom (matching Pic 5)
  ctx.save();
  ctx.translate(cx, cy + 28);
  const wreathSteps = 14;
  for (let i = 0; i < wreathSteps; i++) {
    const t = i / (wreathSteps - 1);
    const angLeft = Math.PI * 0.62 + t * Math.PI * 0.70; // bottom-left up toward crown
    const rx = Math.cos(angLeft) * 335;
    const ry = Math.sin(angLeft) * 320;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(angLeft + Math.PI * 0.55);
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.quadraticCurveTo(22, 0, 0, 34);
    ctx.quadraticCurveTo(-22, 0, 0, -34);
    ctx.fillStyle = goldGrad;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    const angRight = Math.PI * 0.38 - t * Math.PI * 0.70; // bottom-right up toward crown
    const ox = Math.cos(angRight) * 335;
    const oy = Math.sin(angRight) * 320;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(angRight - Math.PI * 0.55);
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.lineTo(18, -14);
    ctx.lineTo(10, -4);
    ctx.lineTo(22, 12);
    ctx.lineTo(0, 36);
    ctx.lineTo(-22, 12);
    ctx.lineTo(-10, -4);
    ctx.lineTo(-18, -14);
    ctx.closePath();
    ctx.fillStyle = goldGrad;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  // Bottom tied silk bow at wreath base
  ctx.save();
  ctx.translate(0, 315);
  ctx.fillStyle = goldGrad;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.5;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(s * 72, -32, s * 86, 22, 0, 12);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.quadraticCurveTo(s * 34, 48, s * 64, 72);
    ctx.lineTo(s * 42, 78);
    ctx.quadraticCurveTo(s * 16, 46, 0, 14);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 6, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // 2. Kiani Royal Crown at top center of the wreath
  ctx.save();
  ctx.translate(cx, cy - 300);
  ctx.fillStyle = goldGrad;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-104, 52);
  ctx.lineTo(-118, -32);
  ctx.quadraticCurveTo(-55, -18, 0, -58);
  ctx.quadraticCurveTo(55, -18, 118, -32);
  ctx.lineTo(104, 52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crown jewel boss & upper aigrette plume
  ctx.beginPath();
  ctx.arc(0, -4, 30, 0, Math.PI * 2);
  ctx.fillStyle = '#22dec8';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -76, 18, 28, 0, 0, Math.PI * 2);
  ctx.fillStyle = goldGrad;
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 3. Rising Radiant Sun behind Lion's Back (zero center black dot!)
  ctx.save();
  ctx.translate(cx + 22, cy - 36);
  const sunR = 112;
  for (let i = 0; i < 19; i++) {
    const a = -Math.PI * 0.92 + (i / 18) * Math.PI * 0.94;
    const len = i % 2 === 0 ? 220 : 178;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(-9, -sunR + 8);
    ctx.lineTo(0, -len);
    ctx.lineTo(9, -sunR + 8);
    ctx.closePath();
    ctx.fillStyle = goldGrad;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, sunR, Math.PI, 0, false);
  ctx.closePath();
  ctx.fillStyle = '#18cbb6';
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();

  // 4. Sculpted Twisted Ground Bar underneath the Lion
  ctx.save();
  ctx.translate(cx, cy + 165);
  ctx.beginPath();
  ctx.roundRect(-248, -14, 496, 28, 12);
  ctx.fillStyle = goldGrad;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();

  // 5. Stepping Crowned Lion holding curved Shamshir (Pic 5 Heraldic Profile)
  ctx.save();
  ctx.translate(cx - 12, cy + 10);
  ctx.fillStyle = goldGrad;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;

  // Curved S-tail raised cleanly
  ctx.beginPath();
  ctx.moveTo(118, 28);
  ctx.bezierCurveTo(212, -26, 178, -142, 232, -138);
  ctx.bezierCurveTo(265, -135, 272, -104, 246, -92);
  ctx.bezierCurveTo(205, -110, 212, -12, 126, 48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Curved Shamshir sword gripped in raised right paw
  ctx.beginPath();
  ctx.moveTo(-162, -46);
  ctx.quadraticCurveTo(-194, -172, -62, -206);
  ctx.quadraticCurveTo(-132, -158, -136, -42);
  ctx.closePath();
  ctx.fillStyle = '#20d6c0';
  ctx.fill();
  ctx.stroke();

  // Sword crossguard & pommel
  ctx.beginPath();
  ctx.roundRect(-176, -54, 48, 16, 6);
  ctx.fillStyle = goldGrad;
  ctx.fill();
  ctx.stroke();

  // Lion Hind Legs, Torso & Striding Front Forepaws on bar
  ctx.beginPath();
  ctx.moveTo(56, 48); // belly
  ctx.quadraticCurveTo(96, 56, 126, 20); // rump
  ctx.quadraticCurveTo(138, 92, 120, 148); // rear hind leg
  ctx.lineTo(86, 148);
  ctx.lineTo(94, 86);
  ctx.lineTo(54, 148); // far hind leg
  ctx.lineTo(22, 148);
  ctx.lineTo(42, 82);
  ctx.lineTo(-34, 82); // chest to front supporting leg
  ctx.lineTo(-42, 148);
  ctx.lineTo(-76, 148);
  ctx.lineTo(-78, 72);
  ctx.lineTo(-148, 48); // outstretched forward paw
  ctx.lineTo(-152, 20);
  ctx.lineTo(-92, 34);
  ctx.lineTo(-156, -24); // raised arm holding hilt
  ctx.lineTo(-136, -46);
  ctx.lineTo(-74, 2);
  ctx.quadraticCurveTo(-30, -28, 38, -14); // back line
  ctx.closePath();
  ctx.fillStyle = goldGrad;
  ctx.fill();
  ctx.stroke();

  // Lion Mane & Noble Face facing forward-left
  ctx.beginPath();
  ctx.ellipse(-66, -34, 72, 86, 0.12, 0, Math.PI * 2);
  ctx.fillStyle = goldGrad;
  ctx.fill();
  ctx.stroke();

  // Mane tuft ridges
  for (let m = 0; m < 10; m++) {
    const a = -Math.PI * 0.8 + (m / 9) * Math.PI * 1.6;
    ctx.beginPath();
    ctx.arc(-66 + Math.cos(a) * 62, -34 + Math.sin(a) * 74, 16, 0, Math.PI * 2);
    ctx.fillStyle = '#06a694';
    ctx.fill();
    ctx.stroke();
  }

  // Face oval
  ctx.beginPath();
  ctx.ellipse(-74, -54, 34, 38, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#14c2ae';
  ctx.fill();
  ctx.stroke();

  // Expressive eyes, nose & calm strength
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(-86, -62, 4.5, 0, Math.PI * 2);
  ctx.arc(-62, -62, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-80, -44);
  ctx.lineTo(-68, -44);
  ctx.lineTo(-74, -36);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

/**
 * Generates Pic 4 (Crimson background + Golden Achaemenid Shahbaz Falcon flag)
 * immediately into a CanvasTexture and swaps seamlessly to the crisp Pic 4 PNG on decode.
 */
function createPic4ShahbazTexture(maxAniso: number, onReady?: () => void): THREE.CanvasTexture {
  const size = 768;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Immediate faithful crimson field until Pic 4 PNG paints in
  ctx.fillStyle = '#a0090e';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#eec81f';
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.14, 54, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      tex.needsUpdate = true;
      onReady?.();
    };
    img.src = '/assets/aistudio/zen_tjwvaZoQ9R_26cd89f7.png';
  }

  return tex;
}

/**
 * Creates a monumental waving flag standard (used for Left Pic 3 Derafsh Kaviani & Right Pic 4 Shahbaz Falcon Flag)
 * with gilded bronze spearhead, Blue Lotus collar inlay, square silk banner, and 4 individual dynamic wind streamers.
 */
function buildRoyalFlagStandard(
  name: string,
  bronzeMat: THREE.Material,
  goldMat: THREE.Material,
  lotusMat: THREE.Material,
  flagTex: THREE.CanvasTexture,
  linenBump: THREE.CanvasTexture,
  ribbonColors: number[],
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
  windShaders: WindUniformShader[],
  enableShadows: boolean,
  seedOffset: number,
  cacheKeyPrefix: string,
  mastSide: -1 | 1,
): THREE.Group {
  const std = new THREE.Group();
  std.name = name;

  const mastX = mastSide * 1.18;
  const plinthGeo = new THREE.CylinderGeometry(0.40, 0.50, 0.34, 16);
  const poleGeo = new THREE.CylinderGeometry(0.052, 0.072, 6.2, 14);
  const lotusCollarGeo = new THREE.TorusGeometry(0.11, 0.032, 10, 20);
  lotusCollarGeo.rotateX(Math.PI * 0.5);
  const crossbarGeo = new THREE.CylinderGeometry(0.038, 0.038, 2.18, 12);
  crossbarGeo.rotateZ(Math.PI * 0.5);
  const spearGeo = new THREE.ConeGeometry(0.125, 0.50, 8);
  const orbGeo = new THREE.SphereGeometry(0.105, 14, 14);
  const endFinialGeo = new THREE.SphereGeometry(0.075, 12, 12);
  geometries.push(plinthGeo, poleGeo, lotusCollarGeo, crossbarGeo, spearGeo, orbGeo, endFinialGeo);

  // Plinth & vertical mast mounted strictly to the outer side so the hanging flag & streamers NEVER touch or clip the stand!
  const plinth = new THREE.Mesh(plinthGeo, bronzeMat);
  plinth.position.set(mastX, 0.17, 0);
  plinth.castShadow = enableShadows;
  std.add(plinth);

  const pole = new THREE.Mesh(poleGeo, goldMat);
  pole.position.set(mastX, 3.1, 0);
  pole.castShadow = enableShadows;
  std.add(pole);

  const collar = new THREE.Mesh(lotusCollarGeo, lotusMat);
  collar.position.set(mastX, 5.58, 0);
  std.add(collar);

  const orb = new THREE.Mesh(orbGeo, goldMat);
  orb.position.set(mastX, 6.22, 0);
  std.add(orb);

  const spear = new THREE.Mesh(spearGeo, goldMat);
  spear.position.set(mastX, 6.54, 0);
  std.add(spear);

  // Horizontal cantilevered yardarm reaching inward from mastX across x = -0.96..+0.96
  const bar = new THREE.Mesh(crossbarGeo, goldMat);
  bar.position.set(mastSide * 0.11, 5.58, 0);
  std.add(bar);

  const barTipFinial = new THREE.Mesh(endFinialGeo, lotusMat);
  barTipFinial.position.set(-mastSide * 0.98, 5.58, 0);
  std.add(barTipFinial);

  // Monumental waving flag cloth (1.64m x 1.64m) suspended cleanly in open space at x = 0
  const apronGeo = new THREE.PlaneGeometry(1.64, 1.64, 18, 18);
  apronGeo.translate(0, -0.82, 0);
  geometries.push(apronGeo);

  const apronMat = new THREE.MeshPhysicalMaterial({
    map: flagTex,
    bumpMap: linenBump,
    bumpScale: 0.024,
    roughness: 0.80,
    metalness: 0.04,
    sheen: 0.84,
    sheenRoughness: 0.58,
    sheenColor: new THREE.Color(0xf0c97e),
    side: THREE.DoubleSide,
    emissive: new THREE.Color(0x281014),
    emissiveMap: flagTex,
    emissiveIntensity: 0.24,
  });
  apronMat.customProgramCacheKey = () => `${cacheKeyPrefix}-apron-v2`;
  materials.push(apronMat);

  apronMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindPhase = { value: 0 };
    shader.uniforms.uSeed = { value: seedOffset };
    shader.uniforms.uWindIntensity = { value: 0.14 };
    shader.uniforms.uWindZ = { value: -1.0 };
    shader.uniforms.uCrossDraft = { value: 0.0 };
    windShaders.push(shader);

    shader.vertexShader =
      `uniform float uWindPhase;
       uniform float uSeed;
       uniform float uWindIntensity;
       uniform float uWindZ;
       uniform float uCrossDraft;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float hang = clamp(1.0 - uv.y, 0.0, 1.0);
         float phase = hang * 4.2 - uWindPhase + uSeed;
         float pushMag = min(0.34, uWindIntensity * 0.40);
         float push = pushMag * pow(hang, 1.42);
         float waveAmp = (0.024 + pushMag * 0.12) * pow(hang, 1.28);
         float wave = sin(phase + transformed.x * 1.4) * waveAmp;
         transformed.z += uWindZ * push + wave;
         transformed.y += hang * pushMag * pushMag * 0.28;
         transformed.x += clamp(uCrossDraft, -0.35, 0.35) * 0.14 * pow(hang, 1.4);`,
      );
  };

  const apronMesh = new THREE.Mesh(apronGeo, apronMat);
  apronMesh.position.set(0, 5.54, 0);
  apronMesh.castShadow = enableShadows;
  std.add(apronMesh);

  // 4 separate billowing silk streamers beneath flag hanging well above the floor
  const ribbonGeo = new THREE.PlaneGeometry(0.28, 1.66, 6, 24);
  ribbonGeo.translate(0, -0.83, 0);
  geometries.push(ribbonGeo);

  ribbonColors.forEach((col, rIdx) => {
    const rMat = new THREE.MeshPhysicalMaterial({
      color: col,
      bumpMap: linenBump,
      bumpScale: 0.020,
      roughness: 0.74,
      metalness: 0.05,
      sheen: 0.85,
      sheenColor: new THREE.Color(0xf4d284),
      side: THREE.DoubleSide,
      emissive: new THREE.Color(col),
      emissiveIntensity: 0.18,
    });
    rMat.customProgramCacheKey = () => `${cacheKeyPrefix}-ribbon-${rIdx}-v2`;
    materials.push(rMat);

    rMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindPhase = { value: 0 };
      shader.uniforms.uSeed = { value: seedOffset + rIdx * 0.94 };
      shader.uniforms.uWindIntensity = { value: 0.14 };
      shader.uniforms.uWindZ = { value: -1.0 };
      shader.uniforms.uCrossDraft = { value: 0.0 };
      windShaders.push(shader);

      shader.vertexShader =
        `uniform float uWindPhase;
         uniform float uSeed;
         uniform float uWindIntensity;
         uniform float uWindZ;
         uniform float uCrossDraft;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float hang = clamp(1.0 - uv.y, 0.0, 1.0);
           float phase = hang * 5.0 - uWindPhase * 1.12 + uSeed;
           float pushMag = min(0.46, uWindIntensity * 0.56);
           float push = pushMag * pow(hang, 1.32);
           float wave = (sin(phase) * 0.065 + cos(phase * 1.65) * 0.026) * (0.40 + pushMag * 1.65) * hang;
           transformed.z += uWindZ * push + wave;
           transformed.y += hang * pushMag * pushMag * 0.24;
           transformed.x += clamp(uCrossDraft, -0.35, 0.35) * 0.18 * pow(hang, 1.3) + sin(phase * 0.82) * 0.03 * hang;`,
        );
    };

    const rMesh = new THREE.Mesh(ribbonGeo, rMat);
    const rx = -0.555 + rIdx * 0.37;
    rMesh.position.set(rx, 3.88, 0);
    rMesh.castShadow = enableShadows;
    std.add(rMesh);
  });

  return std;
}

/**
 * Builds a 3D sculpted 12-petal Blue Lotus Blossom (Pic 7) floating atop shallow stone water basins.
 */
function build3DBlueLotusBlossom(
  tealLotusMat: THREE.Material,
  goldMat: THREE.Material,
  geometries: THREE.BufferGeometry[],
): THREE.Group {
  const lotus = new THREE.Group();
  const petalShape = new THREE.Shape();
  petalShape.moveTo(-0.045, 0.0);
  petalShape.lineTo(-0.072, 0.22);
  petalShape.absarc(0, 0.22, 0.072, Math.PI, 0, false);
  petalShape.lineTo(0.045, 0.0);
  petalShape.closePath();

  const petalGeo = new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  geometries.push(petalGeo);

  for (let i = 0; i < 12; i++) {
    const pHolder = new THREE.Group();
    pHolder.rotation.y = (i / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, tealLotusMat);
    petal.rotation.x = Math.PI * 0.42; // gently cupped open lotus angle
    petal.position.z = 0.06;
    pHolder.add(petal);
    lotus.add(pHolder);
  }

  const centerRingGeo = new THREE.TorusGeometry(0.095, 0.018, 8, 24);
  centerRingGeo.rotateX(Math.PI * 0.5);
  const centerDomeGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.04, 18);
  geometries.push(centerRingGeo, centerDomeGeo);

  const ring = new THREE.Mesh(centerRingGeo, goldMat);
  ring.position.y = 0.032;
  const dome = new THREE.Mesh(centerDomeGeo, tealLotusMat);
  dome.position.y = 0.02;
  lotus.add(ring, dome);

  return lotus;
}

/**
 * Builds the Final Sacred Southern Terrace outside the Right South Portal:
 * - Foreground Center: Yazd Atash Behram Zoroastrian Fire Chalice (Atashdan) with roaring eternal flame & rising sparks + twin Blue Lotus basins
 * - Middle Center: Actual pierced 3D Golden Lion & Sun emblem (Pic 5 — NO cloth flag, NO dot)
 * - Left Flag: Monumental waving Derafsh Kaviani (Pic 3) with 4 silk ribbons
 * - Right Flag: Monumental waving Golden Shahbaz Falcon Flag (Pic 4) with crimson/gold ribbons
 * - Top Crown: Actual Golden Faravahar symbol (Pic 2) crowning the Persepolis Sun Gate
 * - Backdrop: Radiant Rising Golden Sun & corona rays
 */
export function createSacredEndScene(
  scene: THREE.Scene,
  maxAniso: number,
  enableShadows: boolean,
  onTextureLoaded?: () => void,
): SacredEndSceneBundle {
  const group = new THREE.Group();
  group.name = 'Southern_Sacred_Sanctuary';
  scene.add(group);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const windShaders: WindUniformShader[] = [];

  const linenBump = createLinenWeaveBumpTexture(maxAniso);
  const hammeredBump = createHammeredMetalBumpTexture(maxAniso);
  const limeStoneTex = createCarvedLimestoneTextures([134, 124, 110], [2, 2], 8831);
  const basaltTex = createCarvedLimestoneTextures([48, 45, 44], [2, 2], 4423);
  const derafshTex = createDerafshKavianiTexture(maxAniso);
  const shahbazTex = createPic4ShahbazTexture(maxAniso, onTextureLoaded);
  const faravaharTex = createPic2FaravaharSymbolTexture(onTextureLoaded);
  const lionSunSymbolTex = createPiercedLionAndSunSymbolTexture(maxAniso);
  const lotusMedallionTex = createBlueLotusMedallionTexture();
  const coronaTex = createSunCoronaTexture();

  textures.push(
    linenBump,
    hammeredBump,
    limeStoneTex.map,
    limeStoneTex.bumpMap,
    limeStoneTex.roughnessMap,
    basaltTex.map,
    basaltTex.bumpMap,
    basaltTex.roughnessMap,
    derafshTex,
    shahbazTex,
    faravaharTex,
    lionSunSymbolTex,
    lotusMedallionTex,
    coronaTex,
  );

  const limestoneMat = new THREE.MeshStandardMaterial({
    map: limeStoneTex.map,
    bumpMap: limeStoneTex.bumpMap,
    bumpScale: 0.030,
    roughnessMap: limeStoneTex.roughnessMap,
    roughness: 0.84,
    metalness: 0.04,
  });
  const basaltMat = new THREE.MeshStandardMaterial({
    map: basaltTex.map,
    bumpMap: basaltTex.bumpMap,
    bumpScale: 0.024,
    roughnessMap: basaltTex.roughnessMap,
    roughness: 0.68,
    metalness: 0.08,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x8d6f40,
    bumpMap: hammeredBump,
    bumpScale: 0.016,
    roughness: 0.34,
    metalness: 0.82,
    envMapIntensity: 1.05,
  });
  const hammeredGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6bb58,
    bumpMap: hammeredBump,
    bumpScale: 0.018,
    roughness: 0.22,
    metalness: 0.88,
    clearcoat: 0.28,
    clearcoatRoughness: 0.28,
    emissive: new THREE.Color(0x3a2406),
    emissiveIntensity: 0.24,
    envMapIntensity: 1.18,
  });
  const blueLotusEnamelMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b9487,
    roughness: 0.28,
    metalness: 0.22,
    clearcoat: 0.65,
    clearcoatRoughness: 0.20,
    emissive: new THREE.Color(0x032622),
    emissiveIntensity: 0.25,
  });
  const lotusMedallionMat = new THREE.MeshStandardMaterial({
    map: lotusMedallionTex,
    roughness: 0.42,
    metalness: 0.14,
  });
  const darkWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e2a2c,
    roughness: 0.12,
    metalness: 0.18,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
  });
  materials.push(
    limestoneMat,
    basaltMat,
    bronzeMat,
    hammeredGoldMat,
    blueLotusEnamelMat,
    lotusMedallionMat,
    darkWaterMat,
  );

  // =========================================================================
  // 1. ZOROASTRIAN ATASHDAN (YAZD ATASH BEHRAM SACRED FIRE CHALICE) at Z = -93.6
  // =========================================================================
  const altarZ = -93.6;
  const altarGroup = new THREE.Group();
  altarGroup.name = 'Zoroastrian_Atashdan';
  altarGroup.position.set(0, 0, altarZ);
  group.add(altarGroup);

  const step1Geo = new THREE.CylinderGeometry(2.65, 2.78, 0.18, 8);
  const step2Geo = new THREE.CylinderGeometry(2.02, 2.14, 0.18, 8);
  const step3Geo = new THREE.CylinderGeometry(1.44, 1.54, 0.18, 8);
  const lotusDiscGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.03, 20);
  lotusDiscGeo.rotateX(Math.PI * 0.5);
  geometries.push(step1Geo, step2Geo, step3Geo, lotusDiscGeo);

  const step1 = new THREE.Mesh(step1Geo, limestoneMat);
  step1.position.y = 0.09;
  step1.receiveShadow = true;
  step1.castShadow = enableShadows;
  const step2 = new THREE.Mesh(step2Geo, basaltMat);
  step2.position.y = 0.27;
  step2.receiveShadow = true;
  step2.castShadow = enableShadows;
  const step3 = new THREE.Mesh(step3Geo, limestoneMat);
  step3.position.y = 0.45;
  step3.receiveShadow = true;
  step3.castShadow = enableShadows;
  altarGroup.add(step1, step2, step3);

  // 8 Blue Lotus carved medallions inset around the middle step of the Atashdan dais
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const med = new THREE.Mesh(lotusDiscGeo, lotusMedallionMat);
    med.position.set(Math.sin(ang) * 2.08, 0.27, Math.cos(ang) * 2.08);
    med.rotation.y = ang;
    altarGroup.add(med);
  }

  // Authentic Yazd Atash Behram stepped brass/bronze fire urn profile
  const urnPts = [
    new THREE.Vector2(0.01, 0.54),
    new THREE.Vector2(0.76, 0.54),
    new THREE.Vector2(0.73, 0.64),
    new THREE.Vector2(0.54, 0.72),
    new THREE.Vector2(0.36, 0.88),
    new THREE.Vector2(0.27, 1.10),
    new THREE.Vector2(0.35, 1.16),
    new THREE.Vector2(0.25, 1.22),
    new THREE.Vector2(0.33, 1.30),
    new THREE.Vector2(0.24, 1.36),
    new THREE.Vector2(0.46, 1.52),
    new THREE.Vector2(0.76, 1.72),
    new THREE.Vector2(0.90, 1.94),
    new THREE.Vector2(0.94, 2.12),
    new THREE.Vector2(0.84, 2.16),
    new THREE.Vector2(0.70, 2.00),
    new THREE.Vector2(0.50, 1.90),
  ];
  const urnGeo = new THREE.LatheGeometry(urnPts, 36);
  const rimTorusGeo = new THREE.TorusGeometry(0.90, 0.046, 10, 36);
  rimTorusGeo.rotateX(Math.PI * 0.5);
  const crownPetalGeo = new THREE.ConeGeometry(0.105, 0.21, 4);
  const emberGeo = new THREE.CircleGeometry(0.74, 28);
  emberGeo.rotateX(-Math.PI * 0.5);
  geometries.push(urnGeo, rimTorusGeo, crownPetalGeo, emberGeo);

  const urnMesh = new THREE.Mesh(urnGeo, hammeredGoldMat);
  urnMesh.castShadow = enableShadows;
  urnMesh.receiveShadow = true;
  altarGroup.add(urnMesh);

  const rimTorus = new THREE.Mesh(rimTorusGeo, bronzeMat);
  rimTorus.position.y = 2.12;
  altarGroup.add(rimTorus);

  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(crownPetalGeo, p % 2 === 0 ? hammeredGoldMat : blueLotusEnamelMat);
    petal.position.set(Math.cos(a) * 0.90, 2.18, Math.sin(a) * 0.90);
    petal.rotation.y = -a;
    altarGroup.add(petal);
  }

  // Pulsing sacred sandalwood charcoal ember bed
  const emberMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float r = length(c);
        float coal = 0.5 + 0.5 * sin(c.x * 18.0 + uTime * 2.4) * cos(c.y * 18.0 - uTime * 2.0);
        float heat = smoothstep(1.0, 0.1, r) * (0.64 + 0.36 * coal);
        vec3 ash = vec3(0.18, 0.07, 0.04);
        vec3 glow = vec3(1.0, 0.58, 0.14);
        gl_FragColor = vec4(mix(ash, glow, heat), 1.0);
      }
    `,
  });
  materials.push(emberMat);

  const emberMesh = new THREE.Mesh(emberGeo, emberMat);
  emberMesh.position.y = 2.06;
  altarGroup.add(emberMesh);

  // Energetic dynamic Eternal Sacred Flame (tall roaring volumetric 4-plane FBM shader flame)
  const sacredFlameGeo = new THREE.PlaneGeometry(1.42, 1.92, 10, 22);
  sacredFlameGeo.translate(0, 0.94, 0);
  geometries.push(sacredFlameGeo);

  const sacredFlameMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uWindPhase: { value: 0 },
      uWindZ: { value: -1.0 },
      uWindIntensity: { value: 0.14 },
      uCrossDraft: { value: 0.0 },
      uGust: { value: 0.25 },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uWindPhase;
      uniform float uWindZ;
      uniform float uWindIntensity;
      uniform float uCrossDraft;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float h = clamp(uv.y, 0.0, 1.0);
        float bend = min(0.46, uWindIntensity * 0.52);
        pos.y *= (0.94 + 0.10 * sin(uTime * 7.6 + uv.x * 4.0) + bend * 0.24);
        pos.z += uWindZ * bend * pow(h, 1.40) + cos(h * 4.8 - uWindPhase * 1.4) * 0.055 * h;
        pos.x += (sin(h * 5.2 - uWindPhase * 1.55) * 0.065 + clamp(uCrossDraft, -0.35, 0.35) * 0.20) * pow(h, 1.28);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uWindPhase;
      uniform float uWindIntensity;
      uniform float uGust;
      varying vec2 vUv;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0; float a = 0.54;
        for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.06; a *= 0.5; }
        return v;
      }

      void main() {
        float x = (vUv.x - 0.5) * 2.0;
        float y = vUv.y;
        float rise = uTime * 2.2 + uWindPhase * 0.95;
        vec2 uvN = vec2(vUv.x * 3.5 + sin(uTime * 2.2 + y * 3.0) * 0.14, vUv.y * 2.9 - rise);
        float n = fbm(uvN);
        float n2 = fbm(uvN * 2.05 + vec2(3.7, -rise * 0.72));

        float baseW = mix(0.78, 0.04, pow(y, 0.80));
        float rad = abs(x) / max(0.04, baseW);
        float sil = 1.0 - smoothstep(0.38, 1.02, rad + (n - 0.5) * 0.62 + (n2 - 0.5) * 0.30);
        float tipH = 0.50 + n2 * 0.34 + 0.08 * sin(uTime * 9.5 + vUv.x * 5.0);
        float vMask = smoothstep(0.0, 0.11, y) * (1.0 - smoothstep(tipH, 1.0, y));
        float alpha = clamp(sil * vMask * (0.98 + min(0.5, uGust) * 0.24), 0.0, 1.0);
        if (alpha < 0.02) discard;

        float core = smoothstep(0.68, 0.07, rad) * smoothstep(0.68, 0.08, y);
        vec3 cInner = vec3(1.0, 0.97, 0.86);
        vec3 cMid = vec3(1.0, 0.64, 0.16);
        vec3 cOuter = vec3(0.84, 0.20, 0.08);
        vec3 col = mix(cOuter, cMid, clamp(sil * 0.92, 0.0, 1.0));
        col = mix(col, cInner, core);
        gl_FragColor = vec4(col * 1.42, alpha * 0.94);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  materials.push(sacredFlameMat);

  const fHolder = new THREE.Group();
  fHolder.position.y = 2.04;
  [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].forEach((rot) => {
    const m = new THREE.Mesh(sacredFlameGeo, sacredFlameMat);
    m.rotation.y = rot;
    fHolder.add(m);
  });
  altarGroup.add(fHolder);

  const flameHaloMat = new THREE.SpriteMaterial({
    map: coronaTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.52,
  });
  materials.push(flameHaloMat);
  const flameHalo = new THREE.Sprite(flameHaloMat);
  flameHalo.position.set(0, 2.85, 0);
  flameHalo.scale.set(3.8, 3.8, 1);
  altarGroup.add(flameHalo);

  const sacredFireLight = new THREE.PointLight(0xffa84c, 5.4, 30, 1.3);
  sacredFireLight.position.set(0, 3.1, 0);
  altarGroup.add(sacredFireLight);

  // Rising glowing Sacred Fire ember sparks above Atashdan
  const sparkCount = 72;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkLife = new Float32Array(sparkCount);
  const sparkPhase = new Float32Array(sparkCount);

  const resetSacredSpark = (i: number, randomProgress = false) => {
    const p = randomProgress ? Math.random() : 0;
    sparkLife[i] = p;
    sparkPhase[i] = Math.random() * Math.PI * 2;
    sparkPos[i * 3] = (Math.random() - 0.5) * 0.72;
    sparkPos[i * 3 + 1] = 2.15 + p * 3.4;
    sparkPos[i * 3 + 2] = (Math.random() - 0.5) * 0.72;
  };
  for (let i = 0; i < sparkCount; i++) resetSacredSpark(i, true);

  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute('aLife', new THREE.BufferAttribute(sparkLife, 1));
  geometries.push(sparkGeo);

  const sparkMat = new THREE.ShaderMaterial({
    vertexShader: `
      attribute float aLife;
      varying float vLife;
      void main() {
        vLife = aLife;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp((18.0 * (1.0 - aLife * 0.5)) / max(1.0, -mv.z), 2.0, 7.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vLife;
      void main() {
        float d = distance(gl_PointCoord, vec2(0.5)) * 2.0;
        if (d > 1.0) discard;
        float g = smoothstep(1.0, 0.0, d);
        float a = g * g * (1.0 - smoothstep(0.6, 1.0, vLife));
        vec3 col = mix(vec3(1.0, 0.90, 0.50), vec3(0.95, 0.36, 0.08), vLife);
        gl_FragColor = vec4(col * 1.45, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  materials.push(sparkMat);
  altarGroup.add(new THREE.Points(sparkGeo, sparkMat));

  // Twin Flanking Basalt Water Basins holding sculpted 3D Blue Lotus Blossoms (Pic 7)
  const basinOuterGeo = new THREE.CylinderGeometry(0.92, 0.98, 0.24, 24);
  const basinWaterGeo = new THREE.CircleGeometry(0.80, 24);
  basinWaterGeo.rotateX(-Math.PI * 0.5);
  geometries.push(basinOuterGeo, basinWaterGeo);

  const lotusBlossoms: THREE.Group[] = [];
  [-4.35, 4.35].forEach((bx, idx) => {
    const bWrap = new THREE.Group();
    bWrap.position.set(bx, 0, -92.4);

    const rim = new THREE.Mesh(basinOuterGeo, basaltMat);
    rim.position.y = 0.12;
    rim.castShadow = enableShadows;
    rim.receiveShadow = true;

    const water = new THREE.Mesh(basinWaterGeo, darkWaterMat);
    water.position.y = 0.245;

    const blossom = build3DBlueLotusBlossom(blueLotusEnamelMat, hammeredGoldMat, geometries);
    blossom.position.y = 0.252;
    blossom.scale.setScalar(1.32);
    blossom.rotation.y = idx * 0.7;
    lotusBlossoms.push(blossom);

    bWrap.add(rim, water, blossom);
    group.add(bWrap);
  });

  // =========================================================================
  // 2. MIDDLE SYMBOL — OPEN PIERCED BLUE-LOTUS TURQUOISE LION & SUN (Pic 5)
  // =========================================================================
  const lsCenter = new THREE.Group();
  lsCenter.name = 'Lion_And_Sun_Middle_Symbol';
  lsCenter.position.set(0, 0, -99.4);
  group.add(lsCenter);

  // Twin slender bronze ceremonial support columns framing the emblem above the Atashdan
  const lsStandPlinthGeo = new THREE.BoxGeometry(2.6, 0.36, 0.85);
  const lsPillarGeo = new THREE.CylinderGeometry(0.055, 0.075, 4.9, 14);
  const lsHaloRingGeo = new THREE.TorusGeometry(1.42, 0.052, 12, 48);
  geometries.push(lsStandPlinthGeo, lsPillarGeo, lsHaloRingGeo);

  const lsStandPlinth = new THREE.Mesh(lsStandPlinthGeo, basaltMat);
  lsStandPlinth.position.y = 0.18;
  lsStandPlinth.castShadow = enableShadows;
  lsCenter.add(lsStandPlinth);

  [-1.12, 1.12].forEach((px) => {
    const pillar = new THREE.Mesh(lsPillarGeo, bronzeMat);
    pillar.position.set(px, 2.65, 0);
    pillar.castShadow = enableShadows;
    lsCenter.add(pillar);
  });

  // Pierced bronze halo ring + 4 cardinal Blue Lotus finials framing the open turquoise Lion & Sun against the rising Sun
  const lsHaloRing = new THREE.Mesh(lsHaloRingGeo, bronzeMat);
  lsHaloRing.position.y = 5.25;
  lsCenter.add(lsHaloRing);

  for (let c = 0; c < 4; c++) {
    const ang = (c * Math.PI) / 2;
    const med = new THREE.Mesh(lotusDiscGeo, lotusMedallionMat);
    med.position.set(Math.sin(ang) * 1.42, 5.25 + Math.cos(ang) * 1.42, 0.055);
    lsCenter.add(med);
  }

  // Layered 3D Pierced Blue-Lotus Turquoise Relief Planes (open sky & sun glow through filigree!)
  const lsReliefGeo = new THREE.PlaneGeometry(2.72, 2.72);
  geometries.push(lsReliefGeo);
  const lsSymbolMat = new THREE.MeshPhysicalMaterial({
    map: lionSunSymbolTex,
    bumpMap: hammeredBump,
    bumpScale: 0.015,
    alphaTest: 0.40,
    transparent: false,
    roughness: 0.24,
    metalness: 0.42,
    clearcoat: 0.56,
    clearcoatRoughness: 0.20,
    emissive: new THREE.Color(0x033c35),
    emissiveMap: lionSunSymbolTex,
    emissiveIntensity: 0.34,
    side: THREE.DoubleSide,
  });
  materials.push(lsSymbolMat);

  [-0.03, -0.015, 0, 0.015, 0.035].forEach((zOff) => {
    const plate = new THREE.Mesh(lsReliefGeo, lsSymbolMat);
    plate.position.set(0, 5.25, zOff + 0.01);
    plate.castShadow = enableShadows;
    lsCenter.add(plate);
  });

  // =========================================================================
  // 3. LEFT FLAG (Pic 3 Derafsh Kaviani) & RIGHT FLAG (Pic 4 Shahbaz Falcon Flag)
  // =========================================================================
  const leftDerafsh = buildRoyalFlagStandard(
    'Derafsh_Kaviani_Left',
    bronzeMat,
    hammeredGoldMat,
    blueLotusEnamelMat,
    derafshTex,
    linenBump,
    [0x9c222e, 0xd9a441, 0x3a2d88, 0xc42728],
    geometries,
    materials,
    windShaders,
    enableShadows,
    0.8,
    'derafsh-left',
    -1,
  );
  leftDerafsh.position.set(-4.05, 0, -97.4);
  leftDerafsh.rotation.y = 0.16;
  group.add(leftDerafsh);

  const rightShahbaz = buildRoyalFlagStandard(
    'Shahbaz_Falcon_Right',
    bronzeMat,
    hammeredGoldMat,
    blueLotusEnamelMat,
    shahbazTex,
    linenBump,
    [0x9e0b0f, 0xe8c220, 0xe8c220, 0x9e0b0f],
    geometries,
    materials,
    windShaders,
    enableShadows,
    3.2,
    'shahbaz-right',
    1,
  );
  rightShahbaz.position.set(4.05, 0, -97.4);
  rightShahbaz.rotation.y = -0.16;
  group.add(rightShahbaz);

  // =========================================================================
  // 4. TOP SYMBOL — OPEN PERSEPOLIS SUN GATE + PIC 2 GOLDEN FARAVAHAR (فروهر) at Z = -102.5
  // =========================================================================
  const gateZ = -102.5;
  const gateGroup = new THREE.Group();
  gateGroup.name = 'Faravahar_Sun_Gate';
  gateGroup.position.set(0, 0, gateZ);
  group.add(gateGroup);

  const pierBaseGeo = new THREE.BoxGeometry(1.5, 0.55, 1.5);
  const pierShaftGeo = new THREE.CylinderGeometry(0.46, 0.52, 6.2, 24);
  const pierCapGeo = new THREE.BoxGeometry(1.35, 0.45, 1.35);
  const lintelGeo = new THREE.BoxGeometry(12.0, 0.62, 1.25);
  geometries.push(pierBaseGeo, pierShaftGeo, pierCapGeo, lintelGeo);

  [-5.1, 5.1].forEach((px) => {
    const pBase = new THREE.Mesh(pierBaseGeo, basaltMat);
    pBase.position.set(px, 0.275, 0);
    pBase.castShadow = enableShadows;
    pBase.receiveShadow = true;
    gateGroup.add(pBase);

    const pCol = new THREE.Mesh(pierShaftGeo, limestoneMat);
    pCol.position.set(px, 3.65, 0);
    pCol.castShadow = enableShadows;
    pCol.receiveShadow = true;
    gateGroup.add(pCol);

    const pCap = new THREE.Mesh(pierCapGeo, limestoneMat);
    pCap.position.set(px, 6.95, 0);
    gateGroup.add(pCap);

    // Blue Lotus carved medallion on each Sun Gate capital block facing viewer
    const capLotus = new THREE.Mesh(lotusDiscGeo, lotusMedallionMat);
    capLotus.position.set(px, 6.95, 0.68);
    capLotus.scale.setScalar(1.35);
    gateGroup.add(capLotus);
  });

  const lintel = new THREE.Mesh(lintelGeo, limestoneMat);
  lintel.position.set(0, 7.45, 0);
  lintel.castShadow = enableShadows;
  gateGroup.add(lintel);

  // Pierced Blue-Lotus Turquoise Faravahar Symbol (Pic 2) crowning open Persepolis Sun Gate lintel (no dark block)
  const faravaharGeo = new THREE.PlaneGeometry(5.3, 2.65);
  geometries.push(faravaharGeo);
  const faravaharMat = new THREE.MeshPhysicalMaterial({
    map: faravaharTex,
    bumpMap: hammeredBump,
    bumpScale: 0.015,
    alphaTest: 0.35,
    transparent: false,
    roughness: 0.24,
    metalness: 0.42,
    clearcoat: 0.56,
    clearcoatRoughness: 0.20,
    emissive: new THREE.Color(0x033c35),
    emissiveMap: faravaharTex,
    emissiveIntensity: 0.34,
    side: THREE.DoubleSide,
  });
  materials.push(faravaharMat);

  const faravaharHolder = new THREE.Group();
  faravaharHolder.name = 'Faravahar_Pic2_Top_Symbol';
  faravaharHolder.position.set(0, 8.92, 0.14);
  [-0.04, -0.02, 0, 0.02, 0.04].forEach((zLayer) => {
    const fPlane = new THREE.Mesh(faravaharGeo, faravaharMat);
    fPlane.position.z = zLayer;
    fPlane.castShadow = enableShadows;
    faravaharHolder.add(fPlane);
  });
  gateGroup.add(faravaharHolder);

  // =========================================================================
  // 5. SINGLE RADIANT RISING GOLDEN SUN ON HORIZON BEYOND GATE (Z = -134.0)
  // =========================================================================
  const sunDiscGeo = new THREE.CircleGeometry(5.2, 48);
  geometries.push(sunDiscGeo);
  const sunDiscMat = new THREE.MeshBasicMaterial({
    color: 0xffd272,
    transparent: true,
    opacity: 0.94,
    fog: false,
  });
  materials.push(sunDiscMat);
  const sunDisc = new THREE.Mesh(sunDiscGeo, sunDiscMat);
  sunDisc.position.set(0, 4.1, -134.0);
  group.add(sunDisc);

  const sunCoronaMat = new THREE.SpriteMaterial({
    map: coronaTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.72,
    fog: false,
  });
  materials.push(sunCoronaMat);
  const sunCorona = new THREE.Sprite(sunCoronaMat);
  sunCorona.position.set(0, 4.1, -133.5);
  sunCorona.scale.set(20.0, 20.0, 1);
  group.add(sunCorona);

  const update = (
    elapsed: number,
    dt: number,
    wind: WindState,
    dawnLevel: number,
    prefersReducedMotion: boolean,
  ) => {
    const t = prefersReducedMotion ? 0 : elapsed;
    const phase = prefersReducedMotion ? 0 : wind.windPhase;

    emberMat.uniforms.uTime.value = t;
    sacredFlameMat.uniforms.uTime.value = t;
    sacredFlameMat.uniforms.uWindPhase.value = phase;
    sacredFlameMat.uniforms.uWindZ.value = wind.worldWindZ;
    sacredFlameMat.uniforms.uWindIntensity.value = prefersReducedMotion ? 0.08 : wind.intensity;
    sacredFlameMat.uniforms.uCrossDraft.value = wind.crossDraft;
    sacredFlameMat.uniforms.uGust.value = wind.gustFactor;

    for (const s of windShaders) {
      s.uniforms.uWindPhase.value = phase;
      s.uniforms.uWindIntensity.value = prefersReducedMotion ? 0.08 : wind.intensity;
      s.uniforms.uWindZ.value = wind.worldWindZ;
      s.uniforms.uCrossDraft.value = wind.crossDraft;
    }

    if (!prefersReducedMotion) {
      sacredFireLight.intensity =
        5.2 + Math.sin(elapsed * 9.0) * 0.55 + Math.cos(elapsed * 14.5) * 0.30 + wind.gustFactor * 0.65;
      flameHaloMat.opacity = 0.46 + Math.sin(elapsed * 9.8) * 0.07 + wind.gustFactor * 0.16;
      fHolder.scale.set(
        1.0 + Math.sin(elapsed * 6.8) * 0.05,
        1.0 + Math.cos(elapsed * 8.2) * 0.07 + wind.gustFactor * 0.14,
        1.0,
      );

      // Animate rising glowing embers from Atashdan eternal flame
      const sPosAttr = sparkGeo.attributes.position as THREE.BufferAttribute;
      const sLifeAttr = sparkGeo.attributes.aLife as THREE.BufferAttribute;
      for (let i = 0; i < sparkCount; i++) {
        const nextLife = sparkLife[i] + dt * (0.42 + wind.intensity * 0.48);
        if (nextLife >= 1.0) {
          resetSacredSpark(i, false);
        } else {
          sparkLife[i] = nextLife;
          const x = sPosAttr.getX(i) + (Math.sin(elapsed * 4.2 + sparkPhase[i]) * 0.30 + wind.crossDraft * 0.72) * dt;
          const y = sPosAttr.getY(i) + (1.45 + wind.intensity * 1.25) * dt;
          const z = sPosAttr.getZ(i) + (wind.worldWindZ * (0.38 + wind.intensity * 2.2) + Math.cos(elapsed * 3.6 + sparkPhase[i]) * 0.22) * dt;
          sPosAttr.setXYZ(i, x, y, z);
          sLifeAttr.setX(i, nextLife);
        }
      }
      sPosAttr.needsUpdate = true;
      sLifeAttr.needsUpdate = true;

      // Gentle lotus blossom breathing bob in flanking water basins
      lotusBlossoms.forEach((lotus, idx) => {
        lotus.rotation.y += dt * 0.08 * (idx === 0 ? 1 : -1);
        lotus.position.y = 0.252 + Math.sin(elapsed * 1.4 + idx * 1.7) * 0.008;
      });

      sunCoronaMat.opacity = 0.50 + dawnLevel * 0.24;
      const pulseScale = 17.0 + Math.sin(elapsed * 0.9) * 0.65;
      sunCorona.scale.set(pulseScale, pulseScale, 1);
    }
  };

  return {
    group,
    update,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
