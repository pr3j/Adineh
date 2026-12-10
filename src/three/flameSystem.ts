import * as THREE from 'three';
import { HALL_CONSTANTS } from './hallDimensions';
import type { WindState } from './windController';

export interface BrazierAndDustBundle {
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

function createFlameHaloTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255, 212, 136, 0.62)');
  grad.addColorStop(0.35, 'rgba(245, 130, 46, 0.26)');
  grad.addColorStop(1.0, 'rgba(180, 48, 18, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a soft layered billowing cloud puff texture for running-speed wind mist clouds.
 */
function createCloudPuffTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const puffs = [
    [size * 0.50, size * 0.50, size * 0.42, 0.42],
    [size * 0.34, size * 0.54, size * 0.28, 0.34],
    [size * 0.66, size * 0.52, size * 0.28, 0.34],
    [size * 0.48, size * 0.38, size * 0.26, 0.30],
    [size * 0.52, size * 0.62, size * 0.26, 0.26],
  ];
  for (const [px, py, r, a] of puffs) {
    const g = ctx.createRadialGradient(px, py, r * 0.08, px, py, r);
    g.addColorStop(0, `rgba(232, 224, 212, ${a})`);
    g.addColorStop(0.5, `rgba(208, 198, 186, ${a * 0.45})`);
    g.addColorStop(1, 'rgba(208, 198, 186, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates Achaemenid-inspired sculpted bronze tripod braziers with dynamic turbulent FBM flames,
 * rising glowing ember sparks, sunlit dust motes, AND billowing running-speed mist clouds when scrolling fast.
 */
export function createBraziersAndDust(
  scene: THREE.Scene,
  enableShadows: boolean,
): BrazierAndDustBundle {
  const group = new THREE.Group();
  group.name = 'Ceremonial_Braziers_And_Dust';
  scene.add(group);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x7d613b,
    roughness: 0.36,
    metalness: 0.78,
    envMapIntensity: 0.95,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x24211f,
    roughness: 0.72,
    metalness: 0.30,
  });
  materials.push(bronzeMat, darkIronMat);

  const legCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.34, 0.02, 0),
    new THREE.Vector3(0.28, 0.36, 0),
    new THREE.Vector3(0.18, 0.88, 0),
    new THREE.Vector3(0.24, 1.20, 0),
  ]);
  const legGeo = new THREE.TubeGeometry(legCurve, 12, 0.032, 8, false);
  const footGeo = new THREE.CylinderGeometry(0.055, 0.07, 0.06, 10);
  const ringBraceGeo = new THREE.TorusGeometry(0.24, 0.024, 8, 24);
  ringBraceGeo.rotateX(Math.PI * 0.5);

  const bowlPts = [
    new THREE.Vector2(0.01, 1.14),
    new THREE.Vector2(0.18, 1.16),
    new THREE.Vector2(0.34, 1.24),
    new THREE.Vector2(0.45, 1.36),
    new THREE.Vector2(0.42, 1.41),
    new THREE.Vector2(0.34, 1.38),
    new THREE.Vector2(0.24, 1.32),
  ];
  const bowlGeo = new THREE.LatheGeometry(bowlPts, 24);
  const rimGeo = new THREE.TorusGeometry(0.43, 0.032, 8, 24);
  rimGeo.rotateX(Math.PI * 0.5);
  const emberBedGeo = new THREE.CircleGeometry(0.33, 18);
  emberBedGeo.rotateX(-Math.PI * 0.5);

  geometries.push(legGeo, footGeo, ringBraceGeo, bowlGeo, rimGeo, emberBedGeo);

  const emberBedMat = new THREE.ShaderMaterial({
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
        float coal = 0.5 + 0.5 * sin(c.x * 16.0 + uTime * 2.1) * cos(c.y * 16.0 - uTime * 1.7);
        float heat = smoothstep(1.0, 0.12, r) * (0.58 + 0.42 * coal);
        vec3 darkAsh = vec3(0.14, 0.06, 0.04);
        vec3 hotEmber = vec3(1.0, 0.48, 0.11);
        gl_FragColor = vec4(mix(darkAsh, hotEmber, heat), 1.0);
      }
    `,
  });
  materials.push(emberBedMat);

  const planeA = new THREE.PlaneGeometry(0.68, 1.22, 10, 20);
  planeA.translate(0, 0.58, 0);
  geometries.push(planeA);

  const flameMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uWindPhase: { value: 0 },
      uWindDir: { value: -1.0 },
      uWindIntensity: { value: 0.12 },
      uCrossDraft: { value: 0.0 },
      uGust: { value: 0.25 },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uWindPhase;
      uniform float uWindDir;
      uniform float uWindIntensity;
      uniform float uCrossDraft;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float h = clamp(uv.y, 0.0, 1.0);
        float leanZ = uWindDir * uWindIntensity * 0.42 * pow(h, 1.38);
        float whipZ = cos(h * 5.2 - uWindPhase * 1.9 + uv.x * 3.0) * (0.042 + uWindIntensity * 0.04) * h;
        float swayX = (sin(h * 6.0 - uWindPhase * 2.2) * 0.055 + uCrossDraft * 0.22) * pow(h, 1.25);
        pos.y *= (0.94 + 0.11 * sin(uTime * 8.2 + uv.x * 4.0) + uWindIntensity * 0.12);
        pos.z += leanZ + whipZ;
        pos.x += swayX;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uWindPhase;
      uniform float uGust;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.54;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.08;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        float x = (vUv.x - 0.5) * 2.0;
        float y = vUv.y;

        float scrollUp = uTime * 2.4 + uWindPhase * 0.8;
        vec2 uvNoise = vec2(vUv.x * 3.9 + sin(uTime * 2.2 + y * 3.0) * 0.16, vUv.y * 3.2 - scrollUp);
        float n = fbm(uvNoise);
        float n2 = fbm(uvNoise * 2.1 + vec2(4.2, -uTime * 2.2));

        float baseWidth = mix(0.76, 0.03, pow(y, 0.80));
        float lickJitter = (n - 0.5) * 0.64 + (n2 - 0.5) * 0.32;
        float radialDist = abs(x) / max(0.04, baseWidth);
        float silhouette = 1.0 - smoothstep(0.38, 1.02, radialDist + lickJitter);

        float tipHeight = 0.50 + n2 * 0.34 + 0.08 * sin(uTime * 10.5 + vUv.x * 6.0);
        float verticalMask = smoothstep(0.0, 0.11, y) * (1.0 - smoothstep(tipHeight, 1.0, y));
        float alpha = clamp(silhouette * verticalMask * (0.98 + uGust * 0.22), 0.0, 1.0);

        if (alpha < 0.02) discard;

        float core = smoothstep(0.68, 0.07, radialDist) * smoothstep(0.66, 0.08, y);
        vec3 innerCore = vec3(1.0, 0.97, 0.85);
        vec3 midFlame = vec3(1.0, 0.62, 0.16);
        vec3 outerCrimson = vec3(0.80, 0.18, 0.07);

        vec3 col = mix(outerCrimson, midFlame, clamp(silhouette * 0.92, 0.0, 1.0));
        col = mix(col, innerCore, core);

        gl_FragColor = vec4(col * 1.38, alpha * 0.92);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  materials.push(flameMat);

  const haloTex = createFlameHaloTexture();
  textures.push(haloTex);
  const haloMat = new THREE.SpriteMaterial({
    map: haloTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.48,
  });
  materials.push(haloMat);

  const brazierCoords = [
    { x: -4.2, z: -2.2 },
    { x: 4.2, z: -2.2 },
    { x: -4.4, z: -15.2 },
    { x: 4.4, z: -15.2 },
    { x: -4.4, z: -46.2 },
    { x: 4.4, z: -46.2 },
  ];

  const flameHolders: THREE.Group[] = [];
  brazierCoords.forEach((coord, idx) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(coord.x, 0, coord.z);

    for (let k = 0; k < 3; k++) {
      const ang = (k / 3) * Math.PI * 2 + 0.35;
      const leg = new THREE.Mesh(legGeo, bronzeMat);
      leg.rotation.y = ang;
      leg.castShadow = enableShadows;
      bGroup.add(leg);

      const foot = new THREE.Mesh(footGeo, darkIronMat);
      foot.position.set(Math.cos(ang) * 0.34, 0.03, -Math.sin(ang) * 0.34);
      bGroup.add(foot);
    }

    const midBrace = new THREE.Mesh(ringBraceGeo, bronzeMat);
    midBrace.position.y = 0.60;
    bGroup.add(midBrace);

    const bowl = new THREE.Mesh(bowlGeo, darkIronMat);
    bowl.castShadow = enableShadows;
    bGroup.add(bowl);

    const rim = new THREE.Mesh(rimGeo, bronzeMat);
    rim.position.y = 1.38;
    bGroup.add(rim);

    const coals = new THREE.Mesh(emberBedGeo, emberBedMat);
    coals.position.y = 1.36;
    bGroup.add(coals);

    const fGroup = new THREE.Group();
    fGroup.position.y = 1.34;
    [0, Math.PI / 3, (2 * Math.PI) / 3].forEach((rotY) => {
      const m = new THREE.Mesh(planeA, flameMat);
      m.rotation.y = rotY + idx * 0.5;
      fGroup.add(m);
    });
    bGroup.add(fGroup);
    flameHolders.push(fGroup);

    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 1.82, 0);
    halo.scale.set(2.0, 2.0, 1);
    bGroup.add(halo);

    group.add(bGroup);
  });

  const northWarmLight = new THREE.PointLight(0xffa652, 3.2, 24, 1.45);
  northWarmLight.position.set(0, 2.2, -14.5);
  const midWarmLight = new THREE.PointLight(0xff9c48, 2.7, 26, 1.45);
  midWarmLight.position.set(0, 2.2, -46.2);
  group.add(northWarmLight, midWarmLight);

  // --- Rising Glowing Fire Ember Sparks ---
  const sparkCount = 96;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkLife = new Float32Array(sparkCount);
  const sparkPhase = new Float32Array(sparkCount);

  const resetSpark = (i: number, randomProgress = false) => {
    const bIdx = i % brazierCoords.length;
    const base = brazierCoords[bIdx];
    const progress = randomProgress ? Math.random() : 0;
    sparkLife[i] = progress;
    sparkPhase[i] = Math.random() * Math.PI * 2;
    sparkPos[i * 3] = base.x + (Math.random() - 0.5) * 0.36;
    sparkPos[i * 3 + 1] = 1.42 + progress * 2.6;
    sparkPos[i * 3 + 2] = base.z + (Math.random() - 0.5) * 0.36;
  };
  for (let i = 0; i < sparkCount; i++) resetSpark(i, true);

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
        gl_PointSize = clamp((15.0 * (1.0 - aLife * 0.55)) / max(1.0, -mv.z), 1.8, 6.2);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vLife;
      void main() {
        float d = distance(gl_PointCoord, vec2(0.5)) * 2.0;
        if (d > 1.0) discard;
        float glow = smoothstep(1.0, 0.0, d);
        float alpha = glow * glow * (1.0 - smoothstep(0.65, 1.0, vLife));
        vec3 col = mix(vec3(1.0, 0.88, 0.45), vec3(0.95, 0.32, 0.08), vLife);
        gl_FragColor = vec4(col * 1.4, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  materials.push(sparkMat);
  group.add(new THREE.Points(sparkGeo, sparkMat));

  // --- Dynamic Sprint/Running Speed Clouds & Swirling Mist ---
  const cloudTex = createCloudPuffTexture();
  textures.push(cloudTex);
  const cloudCount = 135;
  const cloudPos = new Float32Array(cloudCount * 3);
  const cloudSeed = new Float32Array(cloudCount);

  for (let i = 0; i < cloudCount; i++) {
    // Frame aisles left/right & overhead/floor so center sightline stays dramatic yet rushing clouds whip past
    const sideSign = i % 2 === 0 ? -1 : 1;
    cloudPos[i * 3] = sideSign * (1.4 + Math.random() * 11.5);
    cloudPos[i * 3 + 1] = 0.4 + Math.random() * 6.8;
    cloudPos[i * 3 + 2] = 6.0 - Math.random() * 102.0;
    cloudSeed[i] = Math.random() * Math.PI * 2;
  }

  const cloudGeo = new THREE.BufferGeometry();
  cloudGeo.setAttribute('position', new THREE.BufferAttribute(cloudPos, 3));
  cloudGeo.setAttribute('aSeed', new THREE.BufferAttribute(cloudSeed, 1));
  geometries.push(cloudGeo);

  const cloudMat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: cloudTex },
      uCloudFactor: { value: 0.0 },
      uTime: { value: 0 },
      uDawn: { value: 0.45 },
    },
    vertexShader: `
      attribute float aSeed;
      varying float vAlpha;
      varying vec3 vColor;
      uniform float uCloudFactor;
      uniform float uTime;
      uniform float uDawn;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(1.5, -mv.z);
        float sizeScale = 1.0 + uCloudFactor * 1.55;
        gl_PointSize = clamp((195.0 * sizeScale) / dist, 18.0, 260.0);

        float nearFade = smoothstep(1.2, 6.0, dist);
        float farFade = smoothstep(55.0, 12.0, dist);
        float shimmer = 0.65 + 0.35 * sin(uTime * 1.4 + aSeed * 8.0);
        vAlpha = uCloudFactor * nearFade * farFade * shimmer * 0.24;

        vColor = mix(vec3(0.76, 0.72, 0.68), vec3(0.95, 0.87, 0.76), uDawn * 0.75);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying float vAlpha;
      varying vec3 vColor;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        float alpha = tex.a * vAlpha;
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(vColor * tex.rgb, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  materials.push(cloudMat);
  const cloudPoints = new THREE.Points(cloudGeo, cloudMat);
  cloudPoints.frustumCulled = false;
  cloudPoints.renderOrder = 3;
  group.add(cloudPoints);

  // --- Atmospheric Dust Motes catching daylight shafts ---
  const dustCount = 185;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = new Float32Array(dustCount);

  for (let i = 0; i < dustCount; i++) {
    const inNorthShaft = i < 110;
    dustPos[i * 3] = (Math.random() - 0.5) * 19.0;
    dustPos[i * 3 + 1] = 0.6 + Math.random() * 8.8;
    dustPos[i * 3 + 2] = inNorthShaft
      ? -2.5 - Math.random() * 30.0
      : -52.0 - Math.random() * 27.0;
    dustSeed[i] = Math.random() * Math.PI * 2;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('aSeed', new THREE.BufferAttribute(dustSeed, 1));
  geometries.push(dustGeo);

  const dustMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDawn: { value: 0.45 },
    },
    vertexShader: `
      attribute float aSeed;
      varying float vAlpha;
      varying vec3 vTint;
      uniform float uTime;
      uniform float uDawn;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp((17.0 + sin(aSeed * 7.0) * 6.0) / max(1.0, -mv.z), 1.5, 5.5);

        float glint = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 1.1 + aSeed * 12.0));
        float distFade = smoothstep(42.0, 4.0, -mv.z);
        vAlpha = glint * distFade * (0.28 + uDawn * 0.28);

        float entranceMask = step(-10.0, position.z) * step(3.5, aSeed);
        vTint = mix(vec3(0.98, 0.88, 0.72), vec3(0.76, 0.22, 0.24), entranceMask * 0.60);

        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      varying vec3 vTint;
      void main() {
        float d = distance(gl_PointCoord, vec2(0.5)) * 2.0;
        float soft = smoothstep(1.0, 0.0, d);
        gl_FragColor = vec4(vTint, soft * soft * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  materials.push(dustMat);
  group.add(new THREE.Points(dustGeo, dustMat));

  const update = (
    elapsed: number,
    dt: number,
    wind: WindState,
    dawnLevel: number,
    prefersReducedMotion: boolean,
  ) => {
    emberBedMat.uniforms.uTime.value = prefersReducedMotion ? 0 : elapsed;
    flameMat.uniforms.uTime.value = prefersReducedMotion ? 0 : elapsed;
    flameMat.uniforms.uWindPhase.value = wind.windPhase;
    flameMat.uniforms.uWindDir.value = wind.worldWindZ;
    flameMat.uniforms.uWindIntensity.value = prefersReducedMotion ? 0.08 : wind.intensity;
    flameMat.uniforms.uCrossDraft.value = wind.crossDraft;
    flameMat.uniforms.uGust.value = wind.gustFactor;

    cloudMat.uniforms.uTime.value = prefersReducedMotion ? 0 : elapsed;
    cloudMat.uniforms.uCloudFactor.value = prefersReducedMotion ? 0 : wind.sprintCloudFactor;
    cloudMat.uniforms.uDawn.value = dawnLevel;

    dustMat.uniforms.uTime.value = prefersReducedMotion ? 0 : elapsed;
    dustMat.uniforms.uDawn.value = dawnLevel;

    if (!prefersReducedMotion) {
      northWarmLight.intensity = 3.0 + Math.sin(elapsed * 9.5) * 0.45 + Math.cos(elapsed * 15.2) * 0.25 + wind.gustFactor * 0.45;
      midWarmLight.intensity = 2.6 + Math.cos(elapsed * 8.4 + 1.4) * 0.38 + wind.gustFactor * 0.38;
      haloMat.opacity = 0.42 + Math.sin(elapsed * 10.5) * 0.06 + wind.gustFactor * 0.16;

      flameHolders.forEach((fh, idx) => {
        const pulse = 1.0 + Math.sin(elapsed * 7.5 + idx * 1.9) * 0.07 + wind.gustFactor * 0.12;
        fh.scale.set(1.0 + Math.cos(elapsed * 6.2 + idx) * 0.05, pulse, 1.0);
      });

      const sPosAttr = sparkGeo.attributes.position as THREE.BufferAttribute;
      const sLifeAttr = sparkGeo.attributes.aLife as THREE.BufferAttribute;
      for (let i = 0; i < sparkCount; i++) {
        const life = sparkLife[i] + dt * (0.48 + wind.intensity * 0.55);
        if (life >= 1.0) {
          resetSpark(i, false);
        } else {
          sparkLife[i] = life;
          const x = sPosAttr.getX(i) + (Math.sin(elapsed * 4.5 + sparkPhase[i]) * 0.24 + wind.crossDraft * 0.65) * dt;
          const y = sPosAttr.getY(i) + (1.15 + wind.intensity * 1.0) * dt;
          const z = sPosAttr.getZ(i) + (wind.worldWindZ * (0.35 + wind.intensity * 2.8) + Math.cos(elapsed * 3.8 + sparkPhase[i]) * 0.16) * dt;
          sPosAttr.setXYZ(i, x, y, z);
          sLifeAttr.setX(i, life);
        }
      }
      sPosAttr.needsUpdate = true;
      sLifeAttr.needsUpdate = true;

      // Running-speed billowing mist clouds whip past viewer in wind direction when scrolling briskly
      if (wind.sprintCloudFactor > 0.01) {
        const cPosAttr = cloudGeo.attributes.position as THREE.BufferAttribute;
        const cVelZ = wind.worldWindZ * (2.8 + wind.sprintCloudFactor * 19.5);
        for (let i = 0; i < cloudCount; i++) {
          let x = cPosAttr.getX(i) + (wind.crossDraft * 1.1 + Math.sin(elapsed * 1.2 + cloudSeed[i]) * 0.16) * dt;
          let y = cPosAttr.getY(i) + Math.cos(elapsed * 0.9 + cloudSeed[i]) * 0.12 * dt;
          let z = cPosAttr.getZ(i) + cVelZ * dt;

          if (z < -98) z = 6.0;
          if (z > 6.5) z = -97.0;
          if (x < -14) x = 14;
          if (x > 14) x = -14;
          cPosAttr.setXYZ(i, x, y, z);
        }
        cPosAttr.needsUpdate = true;
      }

      const attr = dustGeo.attributes.position as THREE.BufferAttribute;
      const zDriftVel = wind.worldWindZ * (0.28 + wind.intensity * 2.4 + wind.sprintCloudFactor * 3.2);
      for (let i = 0; i < dustCount; i++) {
        let x =
          attr.getX(i) + (wind.crossDraft * 0.5 + Math.sin(elapsed * 0.6 + dustSeed[i]) * 0.08) * dt;
        let y = attr.getY(i) + Math.cos(elapsed * 0.5 + dustSeed[i]) * 0.07 * dt;
        let z = attr.getZ(i) + zDriftVel * dt;

        if (z < HALL_CONSTANTS.SOUTH_WALL_Z + 2.0) z = -2.5;
        if (z > -2.0) z = HALL_CONSTANTS.SOUTH_WALL_Z + 2.5;
        if (x < -12) x = 12;
        if (x > 12) x = -12;
        if (y < 0.5) y = 8.6;
        if (y > 9.2) y = 0.7;

        attr.setXYZ(i, x, y, z);
      }
      attr.needsUpdate = true;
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
