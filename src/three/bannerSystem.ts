import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import type { LocaleCode, RemembranceEntry } from '../types/archive';
import { computeBannerSlotSpec } from './hallDimensions';
import type { BannerTarget } from './cameraInteraction';
import type { WindState } from './windController';
import { formatShahanshahiDate } from '../utils/shahanshahi';

export interface BannerRecordMesh {
  memorialId: string;
  group: THREE.Group;
  clothMesh: THREE.Mesh;
  clothMat: THREE.MeshPhysicalMaterial;
  hemBar: THREE.Mesh;
  texture: THREE.CanvasTexture;
  yaw: number;
  target: BannerTarget;
  seedPhase: number;
  hoverAmount: number;
  height: number;
}

export interface BannerSystemBundle {
  group: THREE.Group;
  banners: BannerRecordMesh[];
  hitTargets: THREE.Mesh[];
  findTargetById: (id: string) => BannerTarget | undefined;
  update: (
    elapsed: number,
    dt: number,
    wind: WindState,
    hoveredId: string | null,
    selectedId: string | null,
    prefersReducedMotion: boolean,
  ) => void;
  rebuildForData: (
    entries: RemembranceEntry[],
    locale: LocaleCode,
    maxAniso: number,
  ) => void;
  dispose: () => void;
}

function prepNonIndexed(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.computeVertexNormals();
  return g;
}

/**
 * Draws a crisp 12-petal Persepolis Blue Lotus (نیلوفر آبی, Pic 7) onto a 2D canvas context.
 */
export function drawBlueLotusIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  petalColor = '#0b9487',
  ringStroke = '#f3f0e8',
) {
  ctx.save();
  ctx.translate(cx, cy);

  const petals = 12;
  const innerR = radius * 0.36;
  const outerR = radius * 0.86;
  const tipArcR = radius * 0.175;
  const halfBaseW = radius * 0.11;

  for (let i = 0; i < petals; i++) {
    ctx.save();
    ctx.rotate((i / petals) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(-halfBaseW, -innerR);
    ctx.lineTo(-tipArcR, -outerR);
    ctx.arc(0, -outerR, tipArcR, Math.PI, 0, false);
    ctx.lineTo(halfBaseW, -innerR);
    ctx.closePath();

    ctx.fillStyle = petalColor;
    ctx.fill();
    ctx.strokeStyle = ringStroke;
    ctx.lineWidth = Math.max(1.2, radius * 0.045);
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = petalColor;
  ctx.fill();
  ctx.strokeStyle = ringStroke;
  ctx.lineWidth = Math.max(1.4, radius * 0.05);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.21, 0, Math.PI * 2);
  ctx.fillStyle = petalColor;
  ctx.fill();
  ctx.strokeStyle = ringStroke;
  ctx.lineWidth = Math.max(1.2, radius * 0.045);
  ctx.stroke();

  ctx.restore();
}

/**
 * Generates a realistic 2x2 woven linen & wool twill bump texture with organic slub threads.
 */
export function createLinenWeaveBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Interlaced 2x2 twill weave
  for (let y = 0; y < size; y += 3) {
    const shade = 112 + ((y / 3) % 2 === 0 ? 22 : -14);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 3) {
    const shade = 122 + ((x / 3) % 2 === 0 ? 20 : -16);
    ctx.fillStyle = `rgba(${shade},${shade},${shade},0.52)`;
    ctx.fillRect(x, 0, 2, size);
  }

  // Organic slub warp/weft thread variations
  for (let i = 0; i < 950; i++) {
    const x = (i * 73) % size;
    const y = (i * 137) % size;
    const w = 10 + (i % 34);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(225,225,225,0.18)' : 'rgba(48,48,48,0.18)';
    ctx.fillRect(x, y, w, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 7);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

/**
 * Adds realistic woven wool-linen texture grain, subtle top pleat fold shadows,
 * stitched selvedge edges, and fabric vignette shading.
 */
function paintWeaveOverlay(ctx: CanvasRenderingContext2D, W: number, H: number) {
  // Subtle natural vertical fabric drapery folds gathered under top suspension rings
  const foldCount = 6;
  for (let f = 0; f < foldCount; f++) {
    const fx = (f + 0.5) * (W / foldCount);
    const foldGrad = ctx.createLinearGradient(fx - W * 0.08, 0, fx + W * 0.08, 0);
    foldGrad.addColorStop(0, 'rgba(0,0,0,0.0)');
    foldGrad.addColorStop(0.35, 'rgba(255,248,236,0.032)');
    foldGrad.addColorStop(0.65, 'rgba(0,0,0,0.065)');
    foldGrad.addColorStop(1, 'rgba(0,0,0,0.0)');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(0, 0, W, H);
  }

  // Soft edge lighting vignette
  const edgeVig = ctx.createRadialGradient(
    W * 0.5,
    H * 0.45,
    W * 0.22,
    W * 0.5,
    H * 0.5,
    H * 0.62,
  );
  edgeVig.addColorStop(0, 'rgba(255,248,236,0.04)');
  edgeVig.addColorStop(1, 'rgba(8,6,6,0.36)');
  ctx.fillStyle = edgeVig;
  ctx.fillRect(0, 0, W, H);

  // Fine woven fiber striation
  const step = Math.max(3, Math.round(W / 140));
  for (let y = 0; y < H; y += step * 2) {
    ctx.fillStyle = y % (step * 4) === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.028)';
    ctx.fillRect(0, y, W, step);
  }
  for (let x = 0; x < W; x += step * 2) {
    ctx.fillStyle = x % (step * 4) === 0 ? 'rgba(255,255,255,0.014)' : 'rgba(0,0,0,0.022)';
    ctx.fillRect(x, 0, step, H);
  }
}

/**
 * Generates the authentic Pic 3 Derafsh Kaviani (درفش کاویانی) square royal apron texture:
 * deep royal indigo-violet silk field, crisp scarlet-crimson border, four golden diagonal
 * elongated oval rays, four golden cardinal discs, and central 12-petal golden rosette.
 */
export function createDerafshKavianiTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c42728';
  ctx.fillRect(0, 0, size, size);

  const border = 34;
  const fieldGrad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    52,
    size * 0.5,
    size * 0.5,
    size * 0.58,
  );
  fieldGrad.addColorStop(0, '#3a2d88');
  fieldGrad.addColorStop(1, '#261e62');
  ctx.fillStyle = fieldGrad;
  ctx.fillRect(border, border, size - border * 2, size - border * 2);

  // Inner embroidered gold piping inside red border
  ctx.strokeStyle = 'rgba(236, 200, 74, 0.72)';
  ctx.lineWidth = 4;
  ctx.strokeRect(border + 6, border + 6, size - (border + 6) * 2, size - (border + 6) * 2);

  const cx = size * 0.5;
  const cy = size * 0.5;

  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2 + Math.PI / 4);
    ctx.beginPath();
    ctx.ellipse(0, -322, 72, 236, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#e6d338';
    ctx.fill();
    ctx.strokeStyle = '#f5e878';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  const discDist = 344;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const dx = Math.sin(a) * discDist;
    const dy = -Math.cos(a) * discDist;
    ctx.beginPath();
    ctx.arc(dx, dy, 64, 0, Math.PI * 2);
    ctx.fillStyle = '#e6d338';
    ctx.fill();
    ctx.strokeStyle = '#f5e878';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }

  const petals = 12;
  for (let p = 0; p < petals; p++) {
    ctx.save();
    ctx.rotate((p / petals) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(-15, -45);
    ctx.lineTo(-22, -92);
    ctx.arc(0, -92, 22, Math.PI, 0, false);
    ctx.lineTo(15, -45);
    ctx.closePath();
    ctx.fillStyle = '#e8cf40';
    ctx.fill();
    ctx.strokeStyle = '#9e5418';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, 42, 0, Math.PI * 2);
  ctx.fillStyle = '#ebcf42';
  ctx.fill();
  ctx.strokeStyle = '#9e5418';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  paintWeaveOverlay(ctx, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

/**
 * Renders dignified woven linen memorial banner texture (high-res 768x1380 for authorized photos,
 * crisp memory-efficient 384x690 for prepared column slots so all 100 columns stay snappy).
 */
function renderMemorialBannerCanvas(
  entry: RemembranceEntry,
  locale: LocaleCode,
  onAsyncUpdate: () => void,
): THREE.CanvasTexture {
  const hasPhotoProp = Boolean(entry.photoUrl);
  const W = hasPhotoProp ? 768 : 384;
  const H = hasPhotoProp ? 1380 : 690;
  const s = W / 768; // uniform coordinate scale relative to 768 design space

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const displayName =
    locale === 'fa' || locale === 'ar' ? entry.fullNameFa : entry.fullName;
  const cityLabel = locale === 'fa' || locale === 'ar' ? entry.cityFa : entry.city;
  const dateLabel = formatShahanshahiDate(entry.dateIso, locale);

  const drawFabricBase = (hasPhoto: boolean) => {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#221d1a');
    grad.addColorStop(0.60, '#171413');
    grad.addColorStop(0.90, '#271415');
    grad.addColorStop(1, '#341618');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    paintWeaveOverlay(ctx, W, H);

    // Embroidered bronze & Blue Lotus teal archival double border
    ctx.strokeStyle = 'rgba(206, 172, 118, 0.58)';
    ctx.lineWidth = Math.max(1.5, 4 * s);
    ctx.strokeRect(32 * s, 32 * s, W - 64 * s, H - 64 * s);

    ctx.strokeStyle = 'rgba(13, 148, 136, 0.45)';
    ctx.lineWidth = Math.max(1, 2 * s);
    ctx.strokeRect(48 * s, 48 * s, W - 96 * s, H - 96 * s);

    // Four Blue Lotus corner rosettes (Pic 7 motif)
    const lotusCorners = [
      [56 * s, 56 * s],
      [W - 56 * s, 56 * s],
      [56 * s, H - 56 * s],
      [W - 56 * s, H - 56 * s],
    ];
    for (const [lx, ly] of lotusCorners) {
      drawBlueLotusIcon(ctx, lx, ly, 22 * s, '#0d9488', '#e6d8bd');
    }

    if (!hasPhoto) {
      const glow = ctx.createRadialGradient(
        W * 0.5,
        488 * s,
        18 * s,
        W * 0.5,
        488 * s,
        275 * s,
      );
      glow.addColorStop(0, 'rgba(13, 148, 136, 0.25)');
      glow.addColorStop(0.55, 'rgba(226, 188, 128, 0.16)');
      glow.addColorStop(1, 'rgba(25, 22, 21, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(68 * s, 120 * s, W - 136 * s, 735 * s);

      drawBlueLotusIcon(ctx, W * 0.5, 430 * s, 108 * s, '#0b9487', '#f3efe6');

      ctx.beginPath();
      ctx.arc(W * 0.5, 632 * s, 92 * s, Math.PI, 0, false);
      ctx.strokeStyle = 'rgba(235, 200, 146, 0.78)';
      ctx.lineWidth = Math.max(1.4, 3.2 * s);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(198 * s, 632 * s);
      ctx.lineTo(W - 198 * s, 632 * s);
      ctx.strokeStyle = 'rgba(243, 240, 232, 0.42)';
      ctx.lineWidth = Math.max(1, 2 * s);
      ctx.stroke();

      ctx.fillStyle = 'rgba(216, 182, 128, 0.90)';
      ctx.font = `500 ${Math.round(24 * s)}px "IBM Plex Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(entry.accessionCode, W * 0.5, 138 * s);
    }

    ctx.strokeStyle = 'rgba(206, 174, 122, 0.40)';
    ctx.lineWidth = Math.max(1, 1.5 * s);
    ctx.beginPath();
    ctx.moveTo(116 * s, 976 * s);
    ctx.lineTo(W - 116 * s, 976 * s);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f4f0e8';
    ctx.font = `600 ${Math.round(42 * s)}px "Cormorant Garamond", "Vazirmatn", Georgia, serif`;
    ctx.fillText(displayName.slice(0, 28), W * 0.5, 1044 * s);

    ctx.fillStyle = 'rgba(243, 240, 232, 0.84)';
    ctx.font = `400 ${Math.round(28 * s)}px "Plus Jakarta Sans", "Vazirmatn", sans-serif`;
    ctx.fillText(`${cityLabel} · ${dateLabel}`, W * 0.5, 1110 * s);

    drawBlueLotusIcon(ctx, W * 0.5, 1164 * s, 24 * s, '#0d9488', '#e8dec8');

    ctx.fillStyle = 'rgba(212, 178, 124, 0.85)';
    ctx.font = `500 ${Math.round(22 * s)}px "IBM Plex Mono", monospace`;
    ctx.fillText(entry.accessionCode, W * 0.5, 1228 * s);

    ctx.fillStyle = 'rgba(118, 47, 50, 0.78)';
    ctx.fillRect(52 * s, H - 108 * s, W - 104 * s, 28 * s);
  };

  drawFabricBase(false);

  if (entry.photoUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      drawFabricBase(true);

      const frameX = 72 * s;
      const frameY = 82 * s;
      const frameW = W - 144 * s;
      const frameH = 842 * s;

      const scale = Math.max(frameW / img.width, frameH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = frameX + (frameW - drawW) * 0.5;
      const dy = frameY + (frameH - drawH) * 0.34;

      ctx.save();
      ctx.beginPath();
      ctx.rect(frameX, frameY, frameW, frameH);
      ctx.clip();
      ctx.drawImage(img, dx, dy, drawW, drawH);
      ctx.restore();

      ctx.strokeStyle = 'rgba(226, 192, 138, 0.62)';
      ctx.lineWidth = 3 * s;
      ctx.strokeRect(frameX, frameY, frameW, frameH);

      tex.needsUpdate = true;
      onAsyncUpdate();
    };
    img.onerror = () => {
      drawFabricBase(false);
      tex.needsUpdate = true;
    };
    img.src = entry.photoUrl;
  }

  return tex;
}

function projectWorldWindToLocal(worldX: number, worldZ: number, yaw: number) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return {
    localX: worldX * c - worldZ * s,
    localZ: worldX * s + worldZ * c,
  };
}

/**
 * Creates the Hall of the Hundred Columns memorial banner system.
 * Renders 1 memorial picture flag per column (covering all 100 columns cleanly with instanced hardware)
 * and monotonic phase wind physics that stays smooth at every scroll speed.
 */
export function createBannerSystem(
  scene: THREE.Scene,
  entries: RemembranceEntry[],
  locale: LocaleCode,
  maxAniso: number,
  enableShadows: boolean,
  onTextureLoaded: () => void,
): BannerSystemBundle {
  const group = new THREE.Group();
  group.name = 'Memorial_Banner_System';
  scene.add(group);

  const linenBumpTex = createLinenWeaveBumpTexture(maxAniso);

  const sharedBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x8d7044,
    roughness: 0.34,
    metalness: 0.80,
    envMapIntensity: 0.95,
  });

  const lotusFinialMat = new THREE.MeshStandardMaterial({
    color: 0x0b9487,
    roughness: 0.36,
    metalness: 0.44,
    emissive: new THREE.Color(0x043d38),
    emissiveIntensity: 0.32,
  });

  // Merge static top rod + 5 rings + finial rings + bottom bar finials template pieces
  const crossbarGeo = new THREE.CylinderGeometry(0.042, 0.042, 1.98, 10);
  crossbarGeo.rotateZ(Math.PI * 0.5);
  crossbarGeo.translate(0, 0.03, 0);

  const ringGeo = new THREE.TorusGeometry(0.052, 0.012, 6, 14);
  ringGeo.rotateY(Math.PI * 0.5);

  const finialRingGeo = new THREE.TorusGeometry(0.095, 0.018, 6, 12);
  finialRingGeo.rotateY(Math.PI * 0.5);

  const hardwareParts: THREE.BufferGeometry[] = [prepNonIndexed(crossbarGeo)];
  crossbarGeo.dispose();

  [-0.74, -0.37, 0, 0.37, 0.74].forEach((rx) => {
    const r = ringGeo.clone();
    r.translate(rx, 0.012, 0);
    hardwareParts.push(prepNonIndexed(r));
    r.dispose();
  });
  ringGeo.dispose();

  [-0.99, 0.99].forEach((fx) => {
    const fr = finialRingGeo.clone();
    fr.translate(fx, 0.03, 0);
    hardwareParts.push(prepNonIndexed(fr));
    fr.dispose();
  });
  finialRingGeo.dispose();

  const mergedTopHardwareGeo = BufferGeometryUtils.mergeGeometries(hardwareParts);
  hardwareParts.forEach((p) => p.dispose());

  const collarGeo = new THREE.CylinderGeometry(0.61, 0.61, 0.14, 18);
  const armBracketGeo = new THREE.BoxGeometry(0.10, 0.10, 1.0);
  const finialGeo = new THREE.SphereGeometry(0.075, 8, 8);
  const hemGeo = new THREE.CylinderGeometry(0.028, 0.028, 1.76, 8);
  hemGeo.rotateZ(Math.PI * 0.5);

  const clothGeo = new THREE.PlaneGeometry(1.72, 3.16, 16, 28);
  clothGeo.translate(0, -1.58, 0);

  let banners: BannerRecordMesh[] = [];
  let hitTargets: THREE.Mesh[] = [];
  let hardwareInst: THREE.InstancedMesh | null = null;
  let collarInst: THREE.InstancedMesh | null = null;
  let armInst: THREE.InstancedMesh | null = null;
  let finialInst: THREE.InstancedMesh | null = null;

  const clearExisting = () => {
    if (hardwareInst) {
      group.remove(hardwareInst);
      hardwareInst.dispose();
      hardwareInst = null;
    }
    if (collarInst) {
      group.remove(collarInst);
      collarInst.dispose();
      collarInst = null;
    }
    if (armInst) {
      group.remove(armInst);
      armInst.dispose();
      armInst = null;
    }
    if (finialInst) {
      group.remove(finialInst);
      finialInst.dispose();
      finialInst = null;
    }
    banners.forEach((b) => {
      group.remove(b.group);
      b.clothMat.dispose();
      b.texture.dispose();
    });
    banners = [];
    hitTargets = [];
  };

  const populate = (
    nextEntries: RemembranceEntry[],
    nextLocale: LocaleCode,
    aniso: number,
  ) => {
    clearExisting();
    const count = nextEntries.length;
    if (count === 0) return;

    hardwareInst = new THREE.InstancedMesh(mergedTopHardwareGeo, sharedBronzeMat, count);
    collarInst = new THREE.InstancedMesh(collarGeo, sharedBronzeMat, count);
    armInst = new THREE.InstancedMesh(armBracketGeo, sharedBronzeMat, count);
    finialInst = new THREE.InstancedMesh(finialGeo, lotusFinialMat, count * 2);

    [hardwareInst, collarInst, armInst, finialInst].forEach((inst) => {
      inst.frustumCulled = false;
      group.add(inst);
    });

    const dummy = new THREE.Object3D();
    const anchorWorld = new THREE.Vector3();
    const midWorld = new THREE.Vector3();
    const bannerPos = new THREE.Vector3();

    nextEntries.forEach((entry, slotIndex) => {
      const tex = renderMemorialBannerCanvas(entry, nextLocale, onTextureLoaded);
      tex.anisotropy = Math.min(4, aniso);

      const spec = computeBannerSlotSpec(slotIndex);
      const bGroup = new THREE.Group();
      bGroup.name = `Banner_${entry.id}`;
      bGroup.position.set(spec.x, spec.y, spec.z);
      bGroup.rotation.y = spec.yaw;

      // Place hardware instances cleanly
      dummy.position.set(spec.x, spec.y, spec.z);
      dummy.rotation.set(0, spec.yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      hardwareInst!.setMatrixAt(slotIndex, dummy.matrix);

      // Column collar at column axis
      dummy.position.set(spec.anchorColumnX, spec.y, spec.anchorColumnZ);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      collarInst!.setMatrixAt(slotIndex, dummy.matrix);

      // Connecting bronze arm between column center and banner rod
      anchorWorld.set(spec.anchorColumnX, spec.y, spec.anchorColumnZ);
      bannerPos.set(spec.x, spec.y, spec.z);
      midWorld.copy(anchorWorld).add(bannerPos).multiplyScalar(0.5);
      dummy.position.copy(midWorld);
      dummy.scale.set(1, 1, anchorWorld.distanceTo(bannerPos));
      dummy.lookAt(anchorWorld);
      dummy.updateMatrix();
      armInst!.setMatrixAt(slotIndex, dummy.matrix);

      // Top turquoise lotus finials (left & right ends of rod)
      [-0.99, 0.99].forEach((fx, fSideIdx) => {
        dummy.position.set(fx, 0.03, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), spec.yaw).add(bannerPos);
        dummy.rotation.set(0, spec.yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        finialInst!.setMatrixAt(slotIndex * 2 + fSideIdx, dummy.matrix);
      });

      const clothMat = new THREE.MeshPhysicalMaterial({
        map: tex,
        bumpMap: linenBumpTex,
        bumpScale: 0.028,
        roughness: 0.86,
        metalness: 0.02,
        sheen: 0.78,
        sheenRoughness: 0.60,
        sheenColor: new THREE.Color(0xe2cca8),
        side: THREE.DoubleSide,
        emissive: new THREE.Color(0x221b18),
        emissiveMap: tex,
        emissiveIntensity: 0.25,
      });

      const seedPhase = slotIndex * 1.37 + 0.4;
      clothMat.customProgramCacheKey = () => 'adineh-memorial-cloth-v3';

      clothMat.onBeforeCompile = (shader) => {
        shader.uniforms.uWindPhase = { value: 0 };
        shader.uniforms.uSeed = { value: seedPhase };
        shader.uniforms.uWindIntensity = { value: 0.12 };
        shader.uniforms.uLocalWindX = { value: 0.0 };
        shader.uniforms.uLocalWindZ = { value: -1.0 };
        shader.uniforms.uHover = { value: 0.0 };
        clothMat.userData.shader = shader;

        shader.vertexShader =
          `uniform float uWindPhase;
           uniform float uSeed;
           uniform float uWindIntensity;
           uniform float uLocalWindX;
           uniform float uLocalWindZ;
           uniform float uHover;\n` +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
             float hang = clamp(1.0 - uv.y, 0.0, 1.0);
             float moveEnv = pow(hang, 1.25);

             float phaseA = hang * 4.2 - uWindPhase + uSeed;
             float phaseB = uv.x * 5.8 - uWindPhase * 0.72 + uSeed * 1.4;

             float pushMag = min(0.36, uWindIntensity * 0.42) * pow(hang, 1.38);
             float waveAmp = (0.018 + uWindIntensity * 0.036) * moveEnv;
             float wave = sin(phaseA) * waveAmp + sin(phaseB) * waveAmp * 0.35;

             float gravitySag = -sin(hang * 3.14159) * 0.018 * (1.0 - uHover * 0.25);
             transformed.z += gravitySag + uLocalWindZ * pushMag + wave;
             transformed.x += uLocalWindX * pushMag * 0.72 + cos(phaseB) * waveAmp * 0.45;
             // Conserve banner cloth arc length slightly so fast wind tilts up gently instead of stretching
             transformed.y += hang * pushMag * pushMag * 0.32;`,
          );
      };

      const clothMesh = new THREE.Mesh(clothGeo, clothMat);
      clothMesh.castShadow = enableShadows && slotIndex < 24;
      clothMesh.receiveShadow = enableShadows;
      clothMesh.userData.memorialId = entry.id;
      bGroup.add(clothMesh);

      const hemBar = new THREE.Mesh(hemGeo, sharedBronzeMat);
      hemBar.position.set(0, -spec.height, 0);
      bGroup.add(hemBar);

      group.add(bGroup);

      bGroup.updateMatrixWorld(true);
      const centerLocal = new THREE.Vector3(0, -spec.height * 0.46, 0);
      const centerWorld = bGroup.localToWorld(centerLocal);
      const target: BannerTarget = {
        memorialId: entry.id,
        spec,
        centerWorld: { x: centerWorld.x, y: centerWorld.y, z: centerWorld.z },
      };
      clothMesh.userData.bannerTarget = target;
      hitTargets.push(clothMesh);

      banners.push({
        memorialId: entry.id,
        group: bGroup,
        clothMesh,
        clothMat,
        hemBar,
        texture: tex,
        yaw: spec.yaw,
        target,
        seedPhase,
        hoverAmount: 0,
        height: spec.height,
      });
    });

    [hardwareInst, collarInst, armInst, finialInst].forEach((inst) => {
      inst!.instanceMatrix.needsUpdate = true;
    });
  };

  populate(entries, locale, maxAniso);

  const findTargetById = (id: string): BannerTarget | undefined => {
    return banners.find((b) => b.memorialId === id)?.target ?? undefined;
  };

  const update = (
    _elapsed: number,
    dt: number,
    wind: WindState,
    hoveredId: string | null,
    selectedId: string | null,
    prefersReducedMotion: boolean,
  ) => {
    const hoverAlpha = 1 - Math.exp(-8.0 * Math.min(dt, 0.1));
    const effectiveIntensity = prefersReducedMotion
      ? Math.max(0.08, wind.intensity * 0.4)
      : wind.intensity;

    for (const b of banners) {
      const isHovered = b.memorialId === hoveredId;
      const isSelected = b.memorialId === selectedId;
      const goalHover = isHovered ? 1 : 0;
      b.hoverAmount = b.hoverAmount + (goalHover - b.hoverAmount) * hoverAlpha;

      b.clothMat.emissiveIntensity = isSelected
        ? 0.42
        : 0.25 + b.hoverAmount * 0.12;

      const localWind = projectWorldWindToLocal(
        wind.crossDraft * 0.45,
        wind.worldWindZ,
        b.yaw,
      );

      if (b.clothMat.userData.shader) {
        const u = b.clothMat.userData.shader.uniforms;
        u.uWindPhase.value = wind.windPhase;
        u.uWindIntensity.value = effectiveIntensity;
        u.uLocalWindX.value = localWind.localX;
        u.uLocalWindZ.value = localWind.localZ;
        u.uHover.value = b.hoverAmount;
      }

      // Sync bottom hem bar strictly with cloth bottom vertex kinematics (hang = 1.0)
      const pushMag = Math.min(0.36, effectiveIntensity * 0.42);
      const waveAmp = 0.018 + effectiveIntensity * 0.036;
      const phaseA = 4.2 - wind.windPhase + b.seedPhase;
      const wave = Math.sin(phaseA) * waveAmp;
      b.hemBar.position.z = localWind.localZ * pushMag + wave;
      b.hemBar.position.x = localWind.localX * pushMag * 0.72;
      b.hemBar.position.y = -b.height + pushMag * pushMag * 0.32;
    }
  };

  return {
    group,
    banners,
    hitTargets,
    findTargetById,
    update,
    rebuildForData: populate,
    dispose: () => {
      clearExisting();
      linenBumpTex.dispose();
      mergedTopHardwareGeo.dispose();
      collarGeo.dispose();
      armBracketGeo.dispose();
      finialGeo.dispose();
      hemGeo.dispose();
      clothGeo.dispose();
      sharedBronzeMat.dispose();
      lotusFinialMat.dispose();
    },
  };
}
