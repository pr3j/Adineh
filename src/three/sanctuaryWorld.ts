import * as THREE from 'three';
import type { LocaleCode, RemembranceEntry } from '../types/archive';
import {
  HALL_CONSTANTS,
  getAllColumnObstacles,
  getHallWalkthroughWaypoints,
  type CircleObstacle,
} from './hallDimensions';
import { buildHallOfHundredColumns, type HallArchitectureBundle } from './hallArchitecture';
import { createBannerSystem, type BannerSystemBundle } from './bannerSystem';
import { createBraziersAndDust, type BrazierAndDustBundle } from './flameSystem';
import { createSacredEndScene, type SacredEndSceneBundle } from './sacredEndScene';
import { SharedWindController, type WindState } from './windController';

export interface SanctuaryWorldBundle {
  cameraCurve: THREE.CatmullRomCurve3;
  lookAtCurve: THREE.CatmullRomCurve3;
  bannerSystem: BannerSystemBundle;
  obstacles: CircleObstacle[];
  occluders: THREE.Object3D[];
  windController: SharedWindController;
  update: (
    scrollT: number,
    scrollY: number,
    elapsed: number,
    dt: number,
    hoveredId: string | null,
    selectedId: string | null,
    prefersReducedMotion: boolean,
  ) => WindState;
  updatePortraits: (
    entries: RemembranceEntry[],
    locale: LocaleCode,
    maxAniso: number,
  ) => void;
  dispose: () => void;
}

export function computeResponsiveFov(aspect: number): number {
  return aspect < 1 ? Math.min(60, Math.round(44 / Math.pow(aspect, 0.50))) : 45;
}

/**
 * Orchestrates the Persepolis Hall of the Hundred Columns sanctuary world:
 * - 360° Persepolis dawn sky dome with subtle drifting cirrus wisps & Kuh-e Rahmat ridge silhouette
 * - Natural warm/cool directional + bounce lighting with 2048px GPU shadow mapping
 * - Square 68.5m x 68.5m hall with 100 columns + 16-col Northern Portico + coherent 3-tier timber roof
 * - Human-scale scroll journey (~1.72m eye height) moving cleanly down central aisles
 * - Interactive hanging banners + procedural shader flames + dust driven by one SharedWindController
 */
export function buildSanctuaryWorld(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  remembrance: RemembranceEntry[],
  locale: LocaleCode,
  enableShadows: boolean,
  onTextureLoaded: () => void,
): SanctuaryWorldBundle {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // 1. Balanced Physical Architectural Lighting Rig
  const hemiLight = new THREE.HemisphereLight(0xc2d0e4, 0x3b2c25, 0.78);
  scene.add(hemiLight);

  // Exterior southern sunlit key light casting soft monumental column shadows through doorways
  const sunKeyLight = new THREE.DirectionalLight(0xffdfb0, 2.35);
  sunKeyLight.position.set(16, 20, -108);
  sunKeyLight.castShadow = enableShadows;
  if (enableShadows) {
    sunKeyLight.shadow.mapSize.set(2048, 2048);
    sunKeyLight.shadow.camera.near = 4;
    sunKeyLight.shadow.camera.far = 160;
    sunKeyLight.shadow.camera.left = -40;
    sunKeyLight.shadow.camera.right = 40;
    sunKeyLight.shadow.camera.top = 26;
    sunKeyLight.shadow.camera.bottom = -14;
    sunKeyLight.shadow.bias = -0.0005;
    sunKeyLight.shadow.normalBias = 0.022;
  }
  scene.add(sunKeyLight);

  // North courtyard sky fill illuminating the 16-column Northern Portico and threshold stele
  const northSkyFill = new THREE.DirectionalLight(0xd9e3f2, 1.15);
  northSkyFill.position.set(-14, 15, 26);
  scene.add(northSkyFill);

  // Restrained symbolic deep-crimson light touching the North Entrance threshold plinth subtly
  const symbolicCrimsonAccent = new THREE.PointLight(0x8e1922, 1.85, 14, 1.6);
  symbolicCrimsonAccent.position.set(-1.6, 1.4, 4.4);
  scene.add(symbolicCrimsonAccent);

  // Warm interior architectural bounce illumination so column fluting, bull capitals & cedar coffers read clearly
  const hallBounceA = new THREE.PointLight(0xe5ba82, 3.2, 44, 1.25);
  hallBounceA.position.set(0, 9.2, -22);
  const hallBounceB = new THREE.PointLight(0xecc28a, 3.5, 48, 1.25);
  hallBounceB.position.set(0, 9.6, -46);
  const hallBounceC = new THREE.PointLight(0xf1cc96, 3.2, 44, 1.25);
  hallBounceC.position.set(0, 9.0, -68);
  scene.add(hallBounceA, hallBounceB, hallBounceC);

  // 2. Human-Scale Camera Journey Curve (Eye Height ~1.72m)
  const waypoints = getHallWalkthroughWaypoints();
  const cameraCurve = new THREE.CatmullRomCurve3(
    waypoints.camera.map((p) => new THREE.Vector3(p.x, p.y, p.z)),
    false,
    'catmullrom',
    0.35,
  );

  const lookAtCurve = new THREE.CatmullRomCurve3(
    waypoints.lookAt.map((p) => new THREE.Vector3(p.x, p.y, p.z)),
    false,
    'catmullrom',
    0.35,
  );

  // 3. 360° Persepolis Sky Dome with Drifting Cirrus Clouds & Kuh-e Rahmat Horizon Ridge
  const skyDomeGeo = new THREE.SphereGeometry(155, 36, 24);
  geometries.push(skyDomeGeo);

  const skyDomeMat = new THREE.ShaderMaterial({
    uniforms: {
      uDawn: { value: 0.45 },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz - vec3(0.0, 0.0, -40.0));
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uDawn;
      uniform float uTime;
      varying vec3 vWorldDir;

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
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float elev = clamp(dir.y, -0.2, 1.0);

        // Southern morning sun direction centered just above horizon beyond South Sacred Gate
        vec3 sunDir = normalize(vec3(0.0, 0.045 + uDawn * 0.025, -1.0));
        float sunDot = max(0.0, dot(dir, sunDir));

        // Sky gradient: deep twilight cobalt zenith -> warm Marvdasht amber horizon
        vec3 zenith = mix(vec3(0.05, 0.08, 0.14), vec3(0.14, 0.22, 0.38), uDawn);
        vec3 midSky = mix(vec3(0.14, 0.16, 0.23), vec3(0.32, 0.36, 0.46), uDawn);
        vec3 horizonGlow = mix(vec3(0.36, 0.20, 0.16), vec3(0.92, 0.64, 0.36), uDawn);

        vec3 col = mix(horizonGlow, midSky, smoothstep(0.0, 0.22, elev));
        col = mix(col, zenith, smoothstep(0.18, 0.72, elev));

        // Subtle drifting high cirrus wisps catching morning sun
        if (elev > 0.03) {
          vec2 cloudUv = dir.xz / (elev + 0.16) * 0.75 + vec2(uTime * 0.008, uTime * 0.004);
          float cloud = smoothstep(0.48, 0.84, fbm(cloudUv));
          vec3 cloudCol = mix(vec3(0.32, 0.28, 0.30), vec3(0.94, 0.78, 0.58), uDawn * 0.85 + pow(sunDot, 3.0) * 0.35);
          col = mix(col, cloudCol, cloud * 0.32 * smoothstep(0.03, 0.25, elev));
        }

        // Subtle atmospheric horizon warmth beyond southern portals (single physical sun lives at southern horizon)
        float horizonSpread = pow(sunDot, 5.0) * (0.14 + uDawn * 0.22);
        col += vec3(0.95, 0.66, 0.34) * horizonSpread;

        // Distant Kuh-e Rahmat mountain ridge silhouette along lower horizon
        float azim = atan(dir.x, dir.z);
        float ridgeH = 0.045 + sin(azim * 3.0) * 0.018 + fbm(vec2(azim * 5.2, 1.7)) * 0.055;
        float mountainMask = 1.0 - smoothstep(ridgeH - 0.006, ridgeH + 0.008, elev);
        vec3 mountainCol = mix(vec3(0.09, 0.08, 0.09), vec3(0.24, 0.20, 0.19), uDawn * 0.7 + pow(sunDot, 4.0) * 0.25);
        col = mix(col, mountainCol, mountainMask * 0.92);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  materials.push(skyDomeMat);

  const skyDome = new THREE.Mesh(skyDomeGeo, skyDomeMat);
  skyDome.position.set(0, 0, -40);
  scene.add(skyDome);

  // 4. Restrained Daylight Portal Beams entering diagonally through South & North doorways
  const beamGeo = new THREE.ConeGeometry(4.4, 30, 20, 1, true);
  beamGeo.translate(0, -15, 0);
  beamGeo.rotateX(Math.PI * 0.38);
  geometries.push(beamGeo);

  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uDawn: { value: 0.45 } },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uDawn;
      varying vec2 vUv;
      varying vec3 vNormalView;
      void main() {
        float edgeFade = pow(abs(vNormalView.z), 2.5);
        float axialFade = smoothstep(0.0, 0.78, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        vec3 col = vec3(1.0, 0.84, 0.56);
        gl_FragColor = vec4(col, edgeFade * axialFade * (0.075 + uDawn * 0.135));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  materials.push(beamMat);

  // Slanted light shafts entering from the two South Doorways (X = +/-6.25, Z = -80.5)
  HALL_CONSTANTS.DOORWAY_CENTERS_X.forEach((dx) => {
    const southShaft = new THREE.Mesh(beamGeo, beamMat);
    southShaft.position.set(dx, 6.6, HALL_CONSTANTS.SOUTH_WALL_Z + 1.0);
    southShaft.rotation.y = Math.PI;
    scene.add(southShaft);

    const northShaft = new THREE.Mesh(beamGeo, beamMat);
    northShaft.position.set(dx, 6.4, HALL_CONSTANTS.NORTH_WALL_Z - 0.8);
    scene.add(northShaft);
  });

  // 5. Build Reconstructed Architecture + Banners + Procedural Shader Flames & Dust
  const architecture: HallArchitectureBundle = buildHallOfHundredColumns(
    scene,
    maxAniso,
    enableShadows,
  );
  const bannerSystem: BannerSystemBundle = createBannerSystem(
    scene,
    remembrance,
    locale,
    maxAniso,
    enableShadows,
    onTextureLoaded,
  );
  const braziersAndDust: BrazierAndDustBundle = createBraziersAndDust(scene, enableShadows);
  const sacredEndScene: SacredEndSceneBundle = createSacredEndScene(
    scene,
    maxAniso,
    enableShadows,
    onTextureLoaded,
  );

  const obstacles = getAllColumnObstacles();
  const windController = new SharedWindController();

  const subduedFog = new THREE.Color(0x161414);
  const sunlitFog = new THREE.Color(0x2a231c);
  const workFog = new THREE.Color();

  const update = (
    scrollT: number,
    scrollY: number,
    elapsed: number,
    dt: number,
    hoveredId: string | null,
    selectedId: string | null,
    prefersReducedMotion: boolean,
  ): WindState => {
    const t = THREE.MathUtils.clamp(scrollT, 0, 1);
    const dawnLevel = THREE.MathUtils.clamp(0.32 + t * 0.64, 0.25, 1.0);

    const wind = windController.update(scrollY, dt, prefersReducedMotion);

    skyDomeMat.uniforms.uDawn.value = dawnLevel;
    skyDomeMat.uniforms.uTime.value = prefersReducedMotion ? 0 : elapsed;
    beamMat.uniforms.uDawn.value = dawnLevel;

    sunKeyLight.intensity = 1.7 + dawnLevel * 1.45;
    hemiLight.intensity = 0.68 + dawnLevel * 0.36;
    hallBounceA.intensity = 2.7 + dawnLevel * 1.0;
    hallBounceB.intensity = 2.9 + dawnLevel * 1.1;
    hallBounceC.intensity = 2.6 + dawnLevel * 1.0;

    if (scene.fog instanceof THREE.FogExp2) {
      workFog.copy(subduedFog).lerp(sunlitFog, t * 0.85);
      scene.fog.color.copy(workFog);
      scene.fog.density = THREE.MathUtils.lerp(0.0080, 0.0050, t);
    }

    bannerSystem.update(elapsed, dt, wind, hoveredId, selectedId, prefersReducedMotion);
    braziersAndDust.update(elapsed, dt, wind, dawnLevel, prefersReducedMotion);
    sacredEndScene.update(elapsed, dt, wind, dawnLevel, prefersReducedMotion);

    return wind;
  };

  const updatePortraits = (
    entries: RemembranceEntry[],
    nextLocale: LocaleCode,
    anisotropy: number,
  ) => {
    bannerSystem.rebuildForData(entries, nextLocale, anisotropy);
  };

  return {
    cameraCurve,
    lookAtCurve,
    bannerSystem,
    obstacles,
    occluders: architecture.occluders,
    windController,
    update,
    updatePortraits,
    dispose: () => {
      bannerSystem.dispose();
      braziersAndDust.dispose();
      sacredEndScene.dispose();
      architecture.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
