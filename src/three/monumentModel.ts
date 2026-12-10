import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import type { MonumentDigits } from '../types/archive';

/**
 * Generates high-resolution wet-stone / lacquered mineral micro-bump texture for the threshold stele.
 */
export function createBrushedStoneTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 2) {
      const v = 112 + Math.floor(Math.sin(y * 0.04) * 8 + Math.random() * 26);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 2);
    }
    // Wet dripping fluid micro-rivulets and mineral stone pitting
    for (let x = 0; x < size; x += 6) {
      const a = 0.06 + Math.random() * 0.12;
      ctx.fillStyle = x % 12 === 0 ? `rgba(186,186,186,${a})` : `rgba(45,45,45,${a})`;
      ctx.fillRect(x, 0, 2, size);
    }
    for (let i = 0; i < 2400; i++) {
      const fx = Math.floor(Math.random() * size);
      const fy = Math.floor(Math.random() * size);
      const f = i % 2 === 0 ? 168 : 78;
      ctx.fillStyle = `rgba(${f},${f},${f},0.24)`;
      ctx.fillRect(fx, fy, 3, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates a 12-petal Persepolis Turquoise-Lapis Blue Lotus (Pic 7) stone inlay medallion texture.
 */
export function createBlueLotusMedallionTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size * 0.5;
  const cy = size * 0.5;

  // Carved dark limestone disc ground
  ctx.fillStyle = '#36322f';
  ctx.fillRect(0, 0, size, size);

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2);
  ctx.fillStyle = '#252220';
  ctx.fill();
  ctx.strokeStyle = '#c49b52';
  ctx.lineWidth = 5;
  ctx.stroke();

  // 12 radiating Persian blue-turquoise lotus petals (matching Pic 7 geometry)
  ctx.save();
  ctx.translate(cx, cy);
  const petals = 12;
  for (let i = 0; i < petals; i++) {
    ctx.save();
    ctx.rotate((i / petals) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(-12, -36);
    ctx.lineTo(-19, -86);
    ctx.arc(0, -86, 19, Math.PI, 0, false);
    ctx.lineTo(12, -36);
    ctx.closePath();

    ctx.fillStyle = '#089184';
    ctx.fill();
    ctx.strokeStyle = '#f2efe8';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  // Concentric center ring & inner boss
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#089184';
  ctx.fill();
  ctx.strokeStyle = '#f2efe8';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fillStyle = '#0c7c72';
  ctx.fill();
  ctx.strokeStyle = '#f2efe8';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDigitOneShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-2.55, -2.35);
  s.lineTo(-0.55, -2.35);
  s.lineTo(-0.55, -1.98);
  s.lineTo(-1.12, -1.98);
  s.lineTo(-1.12, 2.38);
  s.lineTo(-1.42, 2.38);
  s.lineTo(-2.65, 1.58);
  s.lineTo(-2.65, 1.18);
  s.lineTo(-1.82, 1.68);
  s.lineTo(-1.82, -1.98);
  s.lineTo(-2.55, -1.98);
  s.closePath();
  return s;
}

function createUpperEightShape(offsetX: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(offsetX - 0.88, -0.34);
  s.quadraticCurveTo(offsetX - 1.15, 0.12, offsetX - 0.56, 0.54);
  s.bezierCurveTo(offsetX - 1.28, 0.96, offsetX - 1.18, 2.36, offsetX + 0.05, 2.38);
  s.bezierCurveTo(offsetX + 1.28, 2.4, offsetX + 1.38, 1.12, offsetX + 0.72, 0.58);
  s.lineTo(offsetX - 0.88, -0.34);
  s.closePath();

  const hole = new THREE.Path();
  hole.absellipse(offsetX + 0.04, 1.44, 0.54, 0.56, 0, Math.PI * 2, true, 0);
  s.holes.push(hole);
  return s;
}

function createLowerNineShape(offsetX: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(offsetX - 0.88, -0.4);
  s.lineTo(offsetX + 0.72, 0.52);
  s.bezierCurveTo(offsetX + 1.46, 0.05, offsetX + 1.56, -1.26, offsetX + 0.88, -2.06);
  s.bezierCurveTo(offsetX + 0.38, -2.64, offsetX - 0.35, -2.92, offsetX - 0.92, -2.98);
  s.lineTo(offsetX - 0.85, -2.68);
  s.bezierCurveTo(offsetX - 0.34, -2.55, offsetX + 0.14, -2.3, offsetX + 0.44, -1.92);
  s.bezierCurveTo(offsetX - 0.68, -2.16, offsetX - 1.38, -1.24, offsetX - 0.88, -0.4);
  s.closePath();

  const hole = new THREE.Path();
  hole.absellipse(offsetX + 0.04, -0.78, 0.58, 0.64, 0, Math.PI * 2, true, 0);
  s.holes.push(hole);
  return s;
}

interface DripTrack {
  droplet: THREE.Mesh;
  originX: number;
  originY: number;
  originZ: number;
  period: number;
  phase: number;
  maxFall: number;
  ripple: THREE.Mesh;
  rippleMat: THREE.MeshBasicMaterial;
}

export interface MonumentBundle {
  group: THREE.Group;
  update: (elapsed: number, dt: number, prefersReducedMotion: boolean) => void;
  dispose: () => void;
}

/**
 * Assembles the sculptural threshold stele ('1819' RTL / '89' LTR) honoring 18–19 Dey 2584 / 8–9 Jan 2026:
 * - Wet glistening deep blood-crimson color across the sculpted numerals with darker arterial veins
 * - Real-time physical blood droplets forming along bottom overhangs, detaching under gravity,
 *   and creating expanding liquid ripples on the dark-crimson basin atop the plinth
 * - 12-petal Persepolis Blue Lotus carved medallions inset around the stepped pedestal
 */
export function buildMonumentModel(
  mode: MonumentDigits,
  scaleFactor = 0.48,
): MonumentBundle {
  const group = new THREE.Group();
  group.name = mode === '1819' ? 'AdinehStele_18_19' : 'AdinehStele_8_9';

  const sculpturePivot = new THREE.Group();
  sculpturePivot.scale.setScalar(scaleFactor);
  sculpturePivot.position.set(0, 2.34, 0);
  group.add(sculpturePivot);

  const brushedTex = createBrushedStoneTexture();
  const lotusTex = createBlueLotusMedallionTexture();

  // Deep glistening arterial crimson finish across upper digits (1 and 8)
  const upperBloodMat = new THREE.MeshPhysicalMaterial({
    color: 0x8f0d16,
    metalness: 0.10,
    roughness: 0.20,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    ior: 1.48,
    bumpMap: brushedTex,
    bumpScale: 0.012,
    emissive: new THREE.Color(0x2d0306),
    emissiveIntensity: 0.28,
    envMapIntensity: 0.95,
  });

  // Deeper rich venous-crimson wet finish across the lower 9 half
  const lowerBloodMat = new THREE.MeshPhysicalMaterial({
    color: 0x6c060d,
    metalness: 0.12,
    roughness: 0.16,
    clearcoat: 0.98,
    clearcoatRoughness: 0.05,
    ior: 1.54,
    bumpMap: brushedTex,
    bumpScale: 0.014,
    emissive: new THREE.Color(0x260204),
    emissiveIntensity: 0.30,
    envMapIntensity: 1.0,
  });

  // Liquid glistening fresh blood droplets & surface trickles
  const freshBloodDropMat = new THREE.MeshPhysicalMaterial({
    color: 0xa40a14,
    metalness: 0.04,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    ior: 1.38,
    emissive: new THREE.Color(0x3a0307),
    emissiveIntensity: 0.35,
    envMapIntensity: 1.15,
  });

  const dawnSeamMat = new THREE.MeshBasicMaterial({
    color: 0xe68c64,
    transparent: true,
    opacity: 0.85,
  });

  const plinthStoneMat = new THREE.MeshStandardMaterial({
    color: 0x45403b,
    roughness: 0.74,
    metalness: 0.06,
    bumpMap: brushedTex,
    bumpScale: 0.012,
  });

  const bronzeTrimMat = new THREE.MeshStandardMaterial({
    color: 0x8f7144,
    roughness: 0.34,
    metalness: 0.80,
    envMapIntensity: 0.92,
  });

  const bloodBasinMat = new THREE.MeshPhysicalMaterial({
    color: 0x4d0409,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    emissive: new THREE.Color(0x220204),
    emissiveIntensity: 0.25,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const lotusMedallionMat = new THREE.MeshStandardMaterial({
    map: lotusTex,
    roughness: 0.52,
    metalness: 0.14,
  });

  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.075,
    bevelSize: 0.058,
    bevelSegments: 5,
    curveSegments: 36,
  };

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [
    upperBloodMat,
    lowerBloodMat,
    freshBloodDropMat,
    dawnSeamMat,
    plinthStoneMat,
    bronzeTrimMat,
    bloodBasinMat,
    lotusMedallionMat,
  ];
  const offsetX = mode === '1819' ? 0.92 : 0.0;

  if (mode === '1819') {
    const oneGeo = new THREE.ExtrudeGeometry(createDigitOneShape(), extrudeSettings);
    oneGeo.translate(0, 0, -0.22);
    geometries.push(oneGeo);
    const oneMesh = new THREE.Mesh(oneGeo, upperBloodMat);
    oneMesh.name = 'Digit_1_Crimson';
    oneMesh.castShadow = true;
    oneMesh.receiveShadow = true;
    sculpturePivot.add(oneMesh);
  }

  const upperGeo = new THREE.ExtrudeGeometry(createUpperEightShape(offsetX), extrudeSettings);
  upperGeo.translate(0, 0, -0.22);
  geometries.push(upperGeo);
  const upperMesh = new THREE.Mesh(upperGeo, upperBloodMat);
  upperMesh.name = 'Upper_Eight_Crimson';
  upperMesh.castShadow = true;
  upperMesh.receiveShadow = true;
  sculpturePivot.add(upperMesh);

  const lowerGeo = new THREE.ExtrudeGeometry(createLowerNineShape(offsetX), extrudeSettings);
  lowerGeo.translate(0, 0, -0.22);
  geometries.push(lowerGeo);
  const lowerMesh = new THREE.Mesh(lowerGeo, lowerBloodMat);
  lowerMesh.name = 'Lower_Nine_BloodCrimson';
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = true;
  sculpturePivot.add(lowerMesh);

  // Subtle luminous blood-amber fracture seam across 8/9 split
  [0.24, -0.24].forEach((zSide, idx) => {
    const seamCurve = new THREE.LineCurve3(
      new THREE.Vector3(offsetX - 0.88, -0.37, zSide),
      new THREE.Vector3(offsetX + 0.72, 0.55, zSide),
    );
    const seamGeo = new THREE.TubeGeometry(seamCurve, 8, 0.021, 8, false);
    geometries.push(seamGeo);
    const seamMesh = new THREE.Mesh(seamGeo, dawnSeamMat);
    seamMesh.name = `Fracture_Seam_${idx}`;
    sculpturePivot.add(seamMesh);
  });

  // Wet surface blood trickle rivulets clinging down the vertical faces of the numerals
  const streakDefs = [
    ...(mode === '1819'
      ? [
          { x: -1.46, yTop: 1.9, yBot: -2.35, z: 0.25 },
          { x: -2.25, yTop: 1.25, yBot: 1.18, z: -0.25 },
          { x: -0.82, yTop: -1.98, yBot: -2.35, z: 0.25 },
        ]
      : []),
    { x: offsetX - 0.45, yTop: 1.95, yBot: -1.85, z: 0.25 },
    { x: offsetX + 0.62, yTop: 0.52, yBot: -2.28, z: 0.25 },
    { x: offsetX + 0.12, yTop: -0.18, yBot: -2.72, z: -0.25 },
  ];

  streakDefs.forEach((st) => {
    const len = Math.max(0.2, st.yTop - st.yBot);
    const streakCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(st.x, st.yTop, st.z),
      new THREE.Vector3(st.x + 0.03, st.yTop - len * 0.35, st.z + Math.sign(st.z) * 0.015),
      new THREE.Vector3(st.x - 0.02, st.yTop - len * 0.72, st.z + Math.sign(st.z) * 0.012),
      new THREE.Vector3(st.x, st.yBot, st.z),
    ]);
    const streakGeo = new THREE.TubeGeometry(streakCurve, 14, 0.024, 6, false);
    geometries.push(streakGeo);
    sculpturePivot.add(new THREE.Mesh(streakGeo, freshBloodDropMat));
  });

  // Sculpted Teardrop Blood Droplet Geometry (LatheGeometry)
  const dropPts = [
    new THREE.Vector2(0.001, -0.14),
    new THREE.Vector2(0.068, -0.10),
    new THREE.Vector2(0.082, -0.02),
    new THREE.Vector2(0.056, 0.08),
    new THREE.Vector2(0.018, 0.19),
    new THREE.Vector2(0.001, 0.25),
  ];
  const dropletGeo = new THREE.LatheGeometry(dropPts, 14);
  const rippleGeo = new THREE.RingGeometry(0.06, 0.11, 24);
  rippleGeo.rotateX(-Math.PI * 0.5);
  geometries.push(dropletGeo, rippleGeo);

  // Grounded carved limestone tiered pedestal + wet blood basin + Blue Lotus medallions
  const plinthStepGeo = new THREE.CylinderGeometry(1.74, 1.88, 0.16, 40);
  const plinthBaseGeo = new THREE.CylinderGeometry(1.42, 1.62, 0.24, 40);
  const basinPoolGeo = new THREE.CircleGeometry(1.06, 48);
  basinPoolGeo.rotateX(-Math.PI * 0.5);
  const inlayRingGeo = new THREE.RingGeometry(1.12, 1.35, 48);
  inlayRingGeo.rotateX(-Math.PI * 0.5);
  const plinthCapGeo = new THREE.CylinderGeometry(1.06, 1.24, 0.34, 40);
  const bronzeCollarGeo = new THREE.TorusGeometry(1.06, 0.032, 10, 40);
  bronzeCollarGeo.rotateX(Math.PI * 0.5);
  const lotusDiscGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.03, 20);
  lotusDiscGeo.rotateX(Math.PI * 0.5);
  geometries.push(
    plinthStepGeo,
    plinthBaseGeo,
    basinPoolGeo,
    inlayRingGeo,
    plinthCapGeo,
    bronzeCollarGeo,
    lotusDiscGeo,
  );

  const plinthStep = new THREE.Mesh(plinthStepGeo, plinthStoneMat);
  plinthStep.position.set(0, 0.08, 0);
  plinthStep.receiveShadow = true;
  plinthStep.castShadow = true;

  const plinthBase = new THREE.Mesh(plinthBaseGeo, plinthStoneMat);
  plinthBase.position.set(0, 0.26, 0);
  plinthBase.receiveShadow = true;
  plinthBase.castShadow = true;

  const inlayRing = new THREE.Mesh(inlayRingGeo, bloodBasinMat);
  inlayRing.position.set(0, 0.382, 0);

  const plinthCap = new THREE.Mesh(plinthCapGeo, plinthStoneMat);
  plinthCap.position.set(0, 0.55, 0);
  plinthCap.receiveShadow = true;
  plinthCap.castShadow = true;

  const basinPool = new THREE.Mesh(basinPoolGeo, bloodBasinMat);
  basinPool.position.set(0, 0.722, 0);

  const bronzeCollar = new THREE.Mesh(bronzeCollarGeo, bronzeTrimMat);
  bronzeCollar.position.set(0, 0.725, 0);

  group.add(plinthStep, plinthBase, inlayRing, plinthCap, basinPool, bronzeCollar);

  // 8 Blue Lotus (Pic 7) carved medallions inset symmetrically around pedestal drum
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const med = new THREE.Mesh(lotusDiscGeo, lotusMedallionMat);
    med.position.set(Math.sin(ang) * 1.15, 0.55, Math.cos(ang) * 1.15);
    med.rotation.y = ang;
    group.add(med);
  }

  // Real animated blood droplets hanging, swelling, falling into the wet basin & rippling
  // Basin surface is at world Y = 0.722; sculpturePivot Y = 2.34, scale = scaleFactor
  const basinLocalY = (0.726 - 2.34) / scaleFactor; // ~ -3.36 in local pivot coordinates
  const dropAnchors = [
    ...(mode === '1819'
      ? [
          { x: -2.42, y: 1.16, z: 0.16, period: 2.35, phase: 0.1 },
          { x: -1.48, y: -2.35, z: 0.20, period: 1.95, phase: 0.6 },
          { x: -0.78, y: -2.35, z: -0.18, period: 2.65, phase: 1.3 },
        ]
      : []),
    { x: offsetX - 0.85, y: -0.44, z: 0.20, period: 2.15, phase: 0.4 },
    { x: offsetX + 0.65, y: 0.45, z: 0.22, period: 2.45, phase: 1.1 },
    { x: offsetX + 0.58, y: -2.18, z: -0.18, period: 1.85, phase: 0.85 },
    { x: offsetX - 0.18, y: -2.80, z: 0.18, period: 1.75, phase: 0.25 },
    { x: offsetX - 0.86, y: -2.96, z: 0.02, period: 2.05, phase: 1.5 },
    { x: offsetX + 0.92, y: -1.85, z: 0.20, period: 2.30, phase: 0.95 },
  ];

  const dripTracks: DripTrack[] = dropAnchors.map((a) => {
    const droplet = new THREE.Mesh(dropletGeo, freshBloodDropMat);
    droplet.position.set(a.x, a.y, a.z);
    sculpturePivot.add(droplet);

    const rMat = new THREE.MeshBasicMaterial({
      color: 0xb8121d,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    materials.push(rMat);

    const ripple = new THREE.Mesh(rippleGeo, rMat);
    ripple.position.set(a.x * scaleFactor, 0.728, a.z * scaleFactor);
    group.add(ripple);

    return {
      droplet,
      originX: a.x,
      originY: a.y,
      originZ: a.z,
      period: a.period,
      phase: a.phase,
      maxFall: Math.max(0.4, a.y - basinLocalY),
      ripple,
      rippleMat: rMat,
    };
  });

  group.userData.pivot = sculpturePivot;

  const update = (elapsed: number, _dt: number, prefersReducedMotion: boolean) => {
    const rotAngle = prefersReducedMotion ? -0.24 : -0.28 + elapsed * 0.14;
    sculpturePivot.rotation.y = rotAngle;

    const cosR = Math.cos(rotAngle);
    const sinR = Math.sin(rotAngle);

    for (const tr of dripTracks) {
      // Even under reduced motion preference, keep subtle gentle droplet shimmer alive
      const t = prefersReducedMotion ? (tr.phase * 0.5) : ((elapsed + tr.phase) % tr.period) / tr.period;

      // Phase 0..0.52: droplet hangs and swells on digit underside; 0.52..0.86: falls under gravity
      const swellEnd = 0.52;
      const fallEnd = 0.86;

      if (t < swellEnd) {
        const swellP = t / swellEnd;
        const easeSwell = Math.pow(swellP, 0.75);
        tr.droplet.visible = true;
        tr.droplet.position.set(tr.originX, tr.originY - easeSwell * 0.08, tr.originZ);
        const s = 0.35 + easeSwell * 0.72;
        tr.droplet.scale.set(s, s * (0.9 + easeSwell * 0.45), s);
      } else if (t < fallEnd) {
        const fallP = (t - swellEnd) / (fallEnd - swellEnd);
        const dropDist = tr.maxFall * (fallP * fallP); // gravity acceleration
        tr.droplet.visible = true;
        tr.droplet.position.set(tr.originX, tr.originY - 0.08 - dropDist, tr.originZ);
        const stretch = 1.15 + fallP * 0.95;
        tr.droplet.scale.set(0.88, stretch, 0.88);
      } else {
        tr.droplet.visible = false;
      }

      // Splash ripple ring expands smoothly on basin surface right after fallEnd
      if (t >= fallEnd && !prefersReducedMotion) {
        const ripP = (t - fallEnd) / (1.0 - fallEnd);
        const rx = (tr.originX * cosR + tr.originZ * sinR) * scaleFactor;
        const rz = (-tr.originX * sinR + tr.originZ * cosR) * scaleFactor;
        tr.ripple.visible = true;
        tr.ripple.position.set(rx, 0.728, rz);
        const rScale = 0.35 + ripP * 2.4;
        tr.ripple.scale.set(rScale, 1, rScale);
        tr.rippleMat.opacity = (1.0 - ripP) * 0.68;
      } else {
        tr.ripple.visible = false;
        tr.rippleMat.opacity = 0;
      }
    }
  };

  return {
    group,
    update,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      brushedTex.dispose();
      lotusTex.dispose();
    },
  };
}

/**
 * Exports the procedural 3D monument ('1819' or '89') to a downloadable .glb 3D model file.
 */
export function exportMonumentAsGlb(mode: MonumentDigits): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const bundle = buildMonumentModel(mode, 1.0);
    const exporter = new GLTFExporter();
    exporter.parse(
      bundle.group,
      (result) => {
        bundle.dispose();
        if (result instanceof ArrayBuffer) {
          resolve(new Blob([result], { type: 'model/gltf-binary' }));
        } else {
          const json = JSON.stringify(result);
          resolve(new Blob([json], { type: 'model/gltf+json' }));
        }
      },
      (err) => {
        bundle.dispose();
        reject(err);
      },
      { binary: true },
    );
  });
}
