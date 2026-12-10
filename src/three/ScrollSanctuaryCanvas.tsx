import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArrowLeft, ArrowRight, Download, Eye, EyeOff, List, X } from 'lucide-react';
import type {
  LocaleCode,
  MonumentDigits,
  RemembranceEntry,
  RoutePath,
} from '../types/archive';
import {
  buildMonumentModel,
  exportMonumentAsGlb,
  type MonumentBundle,
} from './monumentModel';
import {
  buildSanctuaryWorld,
  computeResponsiveFov,
  type SanctuaryWorldBundle,
} from './sanctuaryWorld';
import {
  MemorialCameraStateMachine,
  type CameraPose,
  type InteractionMode,
} from './cameraInteraction';
import { formatShahanshahiDate } from '../utils/shahanshahi';

export interface ChapterJumpItem {
  index: number;
  label: string;
  targetProgress: number;
}

interface ScrollSanctuaryCanvasProps {
  monumentDigits: MonumentDigits;
  locale: LocaleCode;
  dir: 'ltr' | 'rtl';
  remembrance: RemembranceEntry[];
  scrollProgressRef: React.MutableRefObject<number>;
  activeChapter: number;
  chapters: ChapterJumpItem[];
  onJumpToChapter: (progress: number) => void;
  onNavigate: (to: RoutePath) => void;
  onFocusModeChange?: (locked: boolean) => void;
  labels: {
    exportModel: string;
    hideControls: string;
    showControls: string;
    proverbPersian: string;
    proverbTranslated: string;
    viewMemorial: string;
    returnToHall: string;
    hallMemorials: string;
    tourFlags: string;
    fullRecord: string;
    portraitPendingNote: string;
    dateKicker: string;
    headline: string;
  };
}

const _camTargetPos = new THREE.Vector3();
const _lookTargetPos = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3(0, 1.95, 2.2);

function isInteractiveDomElement(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'header, nav, footer, button, a, select, input, textarea, label, [role="dialog"], [data-ui-interactive="true"]',
    ),
  );
}

export const ScrollSanctuaryCanvas: React.FC<ScrollSanctuaryCanvasProps> = ({
  monumentDigits,
  locale,
  dir,
  remembrance,
  scrollProgressRef,
  activeChapter,
  chapters,
  onJumpToChapter,
  onNavigate,
  onFocusModeChange,
  labels,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockOpen, setDockOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );
  const [indexOpen, setIndexOpen] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);
  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);

  const [interactionMode, setInteractionMode] = useState<InteractionMode>('exploring');
  const [focusedMemorialId, setFocusedMemorialId] = useState<string | null>(null);
  const [hoveredBanner, setHoveredBanner] = useState<{
    id: string;
    label: string;
    screenX: number;
    screenY: number;
  } | null>(null);

  const digitsRef = useRef<MonumentDigits>(monumentDigits);
  const remembranceRef = useRef<RemembranceEntry[]>(remembrance);
  const localeRef = useRef<LocaleCode>(locale);

  const switchMonumentRef = useRef<((mode: MonumentDigits) => void) | null>(null);
  const refreshPortraitsRef = useRef<((entries: RemembranceEntry[], loc: LocaleCode) => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const selectBannerByIdRef = useRef<((id: string) => void) | null>(null);
  const exitBannerFocusRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    digitsRef.current = monumentDigits;
    switchMonumentRef.current?.(monumentDigits);
  }, [monumentDigits]);

  useEffect(() => {
    remembranceRef.current = remembrance;
    localeRef.current = locale;
    refreshPortraitsRef.current?.(remembrance, locale);
  }, [remembrance, locale]);

  useEffect(() => {
    onFocusModeChange?.(interactionMode !== 'exploring');
  }, [interactionMode, onFocusModeChange]);

  const handleCloseCloseup = useCallback(() => {
    exitBannerFocusRef.current?.();
  }, []);

  const handleStepMemorial = useCallback(
    (delta: -1 | 1) => {
      if (remembrance.length <= 1) return;
      const currentIdx = focusedMemorialId
        ? remembrance.findIndex((r) => r.id === focusedMemorialId)
        : 0;
      const safeIdx = currentIdx >= 0 ? currentIdx : 0;
      const nextIdx = (safeIdx + delta + remembrance.length) % remembrance.length;
      const nextEntry = remembrance[nextIdx];
      if (nextEntry) {
        selectBannerByIdRef.current?.(nextEntry.id);
      }
    },
    [focusedMemorialId, remembrance],
  );

  const handleCloseUpTour = useCallback(() => {
    if (remembrance.length === 0) return;
    if (interactionMode === 'memorial-focused' && remembrance.length > 1) {
      handleStepMemorial(1);
    } else {
      selectBannerByIdRef.current?.(remembrance[0].id);
    }
  }, [interactionMode, remembrance, handleStepMemorial]);

  // Escape exits close-up; Left/Right arrows cycle memorials smoothly in close-up mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (interactionMode === 'exploring') return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;

      if (e.key === 'Escape') {
        e.preventDefault();
        exitBannerFocusRef.current?.();
      } else if (interactionMode === 'memorial-focused' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        const isNext = dir === 'rtl' ? e.key === 'ArrowLeft' : e.key === 'ArrowRight';
        handleStepMemorial(isNext ? 1 : -1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [interactionMode, dir, handleStepMemorial]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Always keep flames, blood drops, wind ribbons, and atmospheric embers dynamically alive
    const prefersReducedMotion = false;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param) ?? '');
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / Math.max(1, height);
    const isSmallScreen = width < 768;

    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1.5 : 2),
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x161414);
    scene.fog = new THREE.FogExp2(0x161414, 0.0115);

    const camera = new THREE.PerspectiveCamera(computeResponsiveFov(aspect), aspect, 0.1, 180);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.05).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    let worldNeedsStaticRender = false;
    const world: SanctuaryWorldBundle = buildSanctuaryWorld(
      scene,
      renderer,
      remembranceRef.current,
      localeRef.current,
      !isSoftwareGl && !isSmallScreen,
      () => {
        worldNeedsStaticRender = true;
        if (prefersReducedMotion) requestRenderRef.current?.();
      },
    );

    const cameraMachine = new MemorialCameraStateMachine();

    const initT = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);
    world.cameraCurve.getPointAt(initT, camera.position);
    world.lookAtCurve.getPointAt(initT, _currentLookAt);
    camera.lookAt(_currentLookAt);

    // Threshold 18/19 (RTL) or 8/9 (LTR) sculptural stele on carved limestone pedestal (Z = +4.2m)
    let activeMonument: MonumentBundle | null = null;
    const mountMonument = (mode: MonumentDigits) => {
      if (activeMonument) {
        scene.remove(activeMonument.group);
        activeMonument.dispose();
      }
      activeMonument = buildMonumentModel(mode, 0.48);
      activeMonument.group.position.set(0, 0, 4.2);
      scene.add(activeMonument.group);
    };
    mountMonument(digitsRef.current);

    switchMonumentRef.current = (mode: MonumentDigits) => {
      mountMonument(mode);
      requestRenderRef.current?.();
    };

    refreshPortraitsRef.current = (entries: RemembranceEntry[], loc: LocaleCode) => {
      world.updatePortraits(entries, loc, renderer.capabilities.getMaxAnisotropy());
      // Keep focused state intact unless record was removed
      const currentFocused = cameraMachine.getSelectedMemorialId();
      if (currentFocused && !entries.some((e) => e.id === currentFocused)) {
        exitBannerFocusRef.current?.();
      }
      requestRenderRef.current?.();
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting & pointer gesture tracking (differentiates real click/tap vs scroll drag)
    const raycaster = new THREE.Raycaster();
    const ndcPointer = new THREE.Vector2();
    let hoveredId: string | null = null;
    let lastHoverRaycastMs = 0;
    let pointerDownPos: { x: number; y: number } | null = null;
    let targetPointerX = 0;
    let targetPointerY = 0;
    let pointerParallaxX = 0;
    let pointerParallaxY = 0;

    const getCurrentPose = (): CameraPose => ({
      position: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      lookAt: { x: _currentLookAt.x, y: _currentLookAt.y, z: _currentLookAt.z },
    });

    const triggerBannerSelection = (memorialId: string) => {
      const target = world.bannerSystem.findTargetById(memorialId);
      if (!target) return;

      const curW = container.clientWidth || window.innerWidth;
      const curH = container.clientHeight || window.innerHeight;
      const immediatePose = cameraMachine.selectBanner(
        target,
        getCurrentPose(),
        window.scrollY,
        scrollProgressRef.current,
        world.obstacles,
        curW / Math.max(1, curH),
        Boolean(prefersReducedMotion),
      );

      setHoveredBanner(null);
      hoveredId = null;
      document.body.style.cursor = 'default';
      setIndexOpen(false);
      setInteractionMode(cameraMachine.getMode());

      if (immediatePose) {
        camera.position.set(
          immediatePose.position.x,
          immediatePose.position.y,
          immediatePose.position.z,
        );
        _currentLookAt.set(
          immediatePose.lookAt.x,
          immediatePose.lookAt.y,
          immediatePose.lookAt.z,
        );
        camera.lookAt(_currentLookAt);
        setFocusedMemorialId(memorialId);
        renderer.render(scene, camera);
      } else {
        // Hide old panel text while traveling between banners
        setFocusedMemorialId(null);
      }
    };

    selectBannerByIdRef.current = triggerBannerSelection;

    exitBannerFocusRef.current = () => {
      if (cameraMachine.getMode() === 'exploring') return;
      setFocusedMemorialId(null);

      const immediateRestore = cameraMachine.beginReturn(
        getCurrentPose(),
        world.obstacles,
        Boolean(prefersReducedMotion),
      );

      setInteractionMode(cameraMachine.getMode());

      if (immediateRestore) {
        camera.position.set(
          immediateRestore.cameraPos.x,
          immediateRestore.cameraPos.y,
          immediateRestore.cameraPos.z,
        );
        _currentLookAt.set(
          immediateRestore.lookAt.x,
          immediateRestore.lookAt.y,
          immediateRestore.lookAt.z,
        );
        camera.lookAt(_currentLookAt);
        scrollProgressRef.current = immediateRestore.scrollProgress;
        window.scrollTo({ top: immediateRestore.scrollY, behavior: 'auto' });
        renderer.render(scene, camera);
      }
    };

    const pickBannerAtClient = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      ndcPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndcPointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(ndcPointer, camera);
      const hits = raycaster.intersectObjects(world.bannerSystem.hitTargets, true);
      if (hits.length === 0) return null;
      const first = hits[0].object;
      const memId = first.userData?.memorialId as string | undefined;
      return memId || null;
    };

    const onPointerMove = (e: PointerEvent) => {
      targetPointerX = ((e.clientX / Math.max(1, window.innerWidth)) - 0.5) * 0.28;
      targetPointerY = ((e.clientY / Math.max(1, window.innerHeight)) - 0.5) * -0.14;

      if (isInteractiveDomElement(e.target) || cameraMachine.getMode() === 'approaching' || cameraMachine.getMode() === 'returning') {
        if (hoveredId !== null) {
          hoveredId = null;
          setHoveredBanner(null);
          document.body.style.cursor = 'default';
        }
        return;
      }

      const now = performance.now();
      if (now - lastHoverRaycastMs < 48) return;
      lastHoverRaycastMs = now;

      const hitId = pickBannerAtClient(e.clientX, e.clientY);
      if (hitId) {
        const entry = remembranceRef.current.find((r) => r.id === hitId);
        const name = entry
          ? localeRef.current === 'fa' || localeRef.current === 'ar'
            ? entry.fullNameFa
            : entry.fullName
          : '';
        hoveredId = hitId;
        document.body.style.cursor = 'pointer';
        setHoveredBanner({
          id: hitId,
          label: name,
          screenX: Math.min(window.innerWidth - 180, Math.max(20, e.clientX + 14)),
          screenY: Math.min(window.innerHeight - 64, Math.max(74, e.clientY - 22)),
        });
      } else if (hoveredId !== null) {
        hoveredId = null;
        document.body.style.cursor = 'default';
        setHoveredBanner(null);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (isInteractiveDomElement(e.target)) {
        pointerDownPos = null;
        return;
      }
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownPos || isInteractiveDomElement(e.target)) {
        pointerDownPos = null;
        return;
      }
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      pointerDownPos = null;
      if (dist > 10) return; // Ignore scroll/drag swipes

      const hitId = pickBannerAtClient(e.clientX, e.clientY);
      if (hitId) {
        triggerBannerSelection(hitId);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });

    let smoothScroll = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);
    const startMs = performance.now();
    let lastMs = startMs;
    let frameId = 0;
    let disposed = false;

    const updateFrame = (elapsed: number, dt: number) => {
      const mode = cameraMachine.getMode();

      if (mode === 'exploring') {
        const targetScroll = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);
        if (prefersReducedMotion) {
          smoothScroll = targetScroll;
        } else {
          const alpha = 1 - Math.exp(-6.5 * Math.min(dt, 0.1));
          smoothScroll = THREE.MathUtils.lerp(smoothScroll, targetScroll, alpha);
          pointerParallaxX = THREE.MathUtils.lerp(pointerParallaxX, targetPointerX, alpha * 0.65);
          pointerParallaxY = THREE.MathUtils.lerp(pointerParallaxY, targetPointerY, alpha * 0.65);
        }

        world.cameraCurve.getPointAt(smoothScroll, _camTargetPos);
        world.lookAtCurve.getPointAt(smoothScroll, _lookTargetPos);

        // Gentle human-scale peripheral glance parallax
        _camTargetPos.x += pointerParallaxX;
        _camTargetPos.y += pointerParallaxY;

        camera.position.copy(_camTargetPos);
        _currentLookAt.copy(_lookTargetPos);
        camera.lookAt(_currentLookAt);
      } else if (mode === 'approaching' || mode === 'returning') {
        const stepRes = cameraMachine.step(dt);
        if (stepRes.pose) {
          camera.position.set(
            stepRes.pose.position.x,
            stepRes.pose.position.y,
            stepRes.pose.position.z,
          );
          _currentLookAt.set(
            stepRes.pose.lookAt.x,
            stepRes.pose.lookAt.y,
            stepRes.pose.lookAt.z,
          );
          camera.lookAt(_currentLookAt);
        }

        if (stepRes.arrivedAtMemorial) {
          setInteractionMode('memorial-focused');
          setFocusedMemorialId(stepRes.arrivedAtMemorial);
        } else if (stepRes.finishedReturn) {
          const restored = stepRes.finishedReturn;
          setInteractionMode('exploring');
          setFocusedMemorialId(null);
          smoothScroll = restored.scrollProgress;
          scrollProgressRef.current = restored.scrollProgress;
          window.scrollTo({ top: restored.scrollY, behavior: 'auto' });
        }
      } else {
        // 'memorial-focused': keep camera gently anchored on the selected memorial
        camera.lookAt(_currentLookAt);
      }

      world.update(
        smoothScroll,
        mode === 'exploring' ? window.scrollY : cameraMachine.getSavedJourneyState()?.scrollY ?? window.scrollY,
        elapsed,
        dt,
        hoveredId,
        cameraMachine.getSelectedMemorialId(),
        false,
      );

      // Animate dripping blood crimson stele & splash ripples + dignified rotation
      activeMonument?.update(elapsed, dt, false);
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 24);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 4);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 24);
        }
      };
      frameId = window.setTimeout(poll, 4);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastMs) / 1000, 0.32);
      lastMs = now;
      const elapsed = (now - startMs) / 1000;
      updateFrame(elapsed, dt);
      renderer.render(scene, camera);

      if (worldNeedsStaticRender) {
        worldNeedsStaticRender = false;
      }
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const handleScrollForReducedMotion = () => {
      if (!prefersReducedMotion || disposed) return;
      updateFrame(0, 0.016);
      renderer.render(scene, camera);
    };

    requestRenderRef.current = handleScrollForReducedMotion;
    window.addEventListener('scroll', handleScrollForReducedMotion, { passive: true });

    tick();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const nextAspect = w / Math.max(1, h);
      const nextSmall = w < 768;

      camera.fov = computeResponsiveFov(nextAspect);
      camera.aspect = nextAspect;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, nextSmall ? 1.5 : 2),
      );
      renderer.setSize(w, h);

      // Recalculate banner close-up distance smoothly if user resizes / rotates phone during close-up
      const selectedId = cameraMachine.getSelectedMemorialId();
      if (selectedId && cameraMachine.getMode() === 'memorial-focused') {
        const target = world.bannerSystem.findTargetById(selectedId);
        if (target) {
          const resizedPose = cameraMachine.recomputeTargetForResize(
            target,
            world.obstacles,
            nextAspect,
          );
          if (resizedPose) {
            camera.position.set(
              resizedPose.position.x,
              resizedPose.position.y,
              resizedPose.position.z,
            );
            _currentLookAt.set(
              resizedPose.lookAt.x,
              resizedPose.lookAt.y,
              resizedPose.lookAt.z,
            );
            camera.lookAt(_currentLookAt);
          }
        }
      }

      if (prefersReducedMotion) {
        renderer.render(scene, camera);
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      document.body.style.cursor = 'default';
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('scroll', handleScrollForReducedMotion);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      activeMonument?.dispose();
      world.dispose();
      envTexture.dispose();
      renderer.dispose();
    };
  }, []);

  const handleExportGlb = async () => {
    try {
      setExporting(true);
      const blob = await exportMonumentAsGlb(monumentDigits);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `adineh-monument-${monumentDigits}.glb`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const focusedIndex = focusedMemorialId
    ? remembrance.findIndex((r) => r.id === focusedMemorialId)
    : -1;
  const focusedEntry = focusedIndex >= 0 ? remembrance[focusedIndex] : null;
  const ArrowFwd = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const BackArrow = dir === 'rtl' ? ArrowRight : ArrowLeft;

  return (
    <>
      <div
        aria-label="ADINEH Persepolis Hall of the Hundred Columns Sanctuary"
        className="fixed inset-0 z-0 w-screen h-screen overflow-hidden bg-[#161414] select-none pointer-events-none"
      >
        <div
          ref={mountRef}
          data-testid="hero-3d-canvas"
          data-monument-mode={monumentDigits}
          data-interaction-mode={interactionMode}
          className="w-full h-full"
        />

        {(webglUnavailable || contextLost) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#161414] text-[#f3f0e8] px-6 text-center pointer-events-auto">
            <div className="max-w-xl space-y-5">
              <div className="text-xs font-mono-archival uppercase tracking-widest text-[#d4a66a]">
                {labels.dateKicker}
              </div>
              <div dir="ltr" className="font-editorial text-7xl sm:text-8xl font-semibold tracking-tight">
                <span>{monumentDigits === '1819' ? '18' : '8'}</span>
                <span className="text-[#762f32] mx-2">/</span>
                <span className="text-[#b54a4f]">{monumentDigits === '1819' ? '19' : '9'}</span>
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl text-[#f3f0e8]">{labels.headline}</h2>
              <p className="text-sm text-[#c4bdb2]">{labels.proverbTranslated}</p>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('/remembrance')}
                  className="px-4 py-2 text-xs font-medium bg-[#f3f0e8] text-[#171918] rounded-md cursor-pointer"
                >
                  {labels.fullRecord}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Restrained Edge Vignettes for Text Readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/70 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
        />
      </div>

      {/* Subtle Pointer Hover Prompt ("View memorial") */}
      {hoveredBanner && interactionMode === 'exploring' && (
        <div
          aria-hidden="true"
          style={{
            left: `${hoveredBanner.screenX}px`,
            top: `${hoveredBanner.screenY}px`,
          }}
          className="fixed z-25 pointer-events-none px-3 py-1.5 bg-[#161413]/95 text-[#f3f0e8] border border-[#d4a66a]/50 border-s-2 border-s-[#d4a66a] rounded-sm shadow-lg text-xs"
        >
          <div className="font-medium text-[#f3f0e8]">{hoveredBanner.label}</div>
          <div className="text-[10px] font-mono-archival text-[#d4a66a] mt-0.5">
            {labels.viewMemorial}
          </div>
        </div>
      )}

      {/* Integrated Close-Up Memorial Information Panel */}
      {focusedEntry && interactionMode === 'memorial-focused' && (
        <aside
          role="dialog"
          aria-modal="false"
          aria-label={dir === 'rtl' ? focusedEntry.fullNameFa : focusedEntry.fullName}
          data-ui-interactive="true"
          data-testid="memorial-closeup-panel"
          className="fixed z-35 bottom-4 inset-x-3 sm:inset-x-auto sm:end-6 sm:bottom-20 md:top-24 md:bottom-auto md:w-[395px] max-h-[72vh] overflow-y-auto bg-[#131110]/96 text-[#f3f0e8] border border-[#f3f0e8]/20 border-t-2 border-t-[#d4a66a]/70 rounded-sm p-5 sm:p-6 shadow-2xl space-y-4 pointer-events-auto"
        >
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#f3f0e8]/14">
            <div className="space-y-1">
              <div className="text-[11px] font-mono-archival text-[#d4a66a]">
                {focusedEntry.accessionCode} · {formatShahanshahiDate(focusedEntry.dateIso, locale, true)}
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#f3f0e8] leading-tight">
                {dir === 'rtl' ? focusedEntry.fullNameFa : focusedEntry.fullName}
              </h2>
              <div className="text-xs text-[#c4bdb2]">
                {dir === 'rtl' ? focusedEntry.cityFa : focusedEntry.city}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCloseCloseup}
              aria-label={labels.returnToHall}
              data-testid="close-memorial-closeup"
              className="p-2 text-[#c4bdb2] hover:text-[#f3f0e8] border border-[#f3f0e8]/20 rounded-sm transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {focusedEntry.photoUrl ? (
            <div className="overflow-hidden border border-[#f3f0e8]/18 rounded-sm bg-[#1e1b1a] max-h-56 flex items-center justify-center">
              <img
                src={focusedEntry.photoUrl}
                alt={dir === 'rtl' ? focusedEntry.fullNameFa : focusedEntry.fullName}
                className="w-full h-full object-cover max-h-56"
              />
            </div>
          ) : (
            <div className="p-3 border border-[#f3f0e8]/14 bg-[#1c1a19] rounded-sm text-xs text-[#aaa398]">
              {labels.portraitPendingNote}
            </div>
          )}

          <p className="text-sm text-[#e3ddd2] leading-relaxed">
            {focusedEntry.summary[locale]}
          </p>

          {focusedEntry.tributeNote[locale] && (
            <blockquote className="ps-3 border-s-2 border-[#762f32] text-sm font-editorial italic text-[#f3f0e8]/90">
              {focusedEntry.tributeNote[locale]}
            </blockquote>
          )}

          {remembrance.length > 1 && (
            <div className="pt-2 border-t border-[#f3f0e8]/12 flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleStepMemorial(-1)}
                aria-label="Previous memorial"
                data-testid="prev-memorial-btn"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#f3f0e8]/18 text-[#e3ddd2] hover:text-[#f3f0e8] hover:border-[#d4a66a]/55 rounded-sm transition-colors cursor-pointer"
              >
                <BackArrow className="w-3.5 h-3.5" />
              </button>

              <span className="font-mono-archival text-[11px] text-[#c4bdb2] tabular-nums">
                {focusedIndex + 1} / {remembrance.length}
              </span>

              <button
                type="button"
                onClick={() => handleStepMemorial(1)}
                aria-label="Next memorial"
                data-testid="next-memorial-btn"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#f3f0e8]/18 text-[#e3ddd2] hover:text-[#f3f0e8] hover:border-[#d4a66a]/55 rounded-sm transition-colors cursor-pointer"
              >
                <ArrowFwd className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="pt-2 border-t border-[#f3f0e8]/14 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleCloseCloseup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#f3f0e8] text-[#171918] rounded-sm hover:bg-[#e3ddd2] transition-colors cursor-pointer"
            >
              <BackArrow className="w-3.5 h-3.5" />
              <span>{labels.returnToHall}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/remembrance')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#d4a66a] hover:text-[#f3f0e8] border border-[#d4a66a]/35 rounded-sm transition-colors cursor-pointer"
            >
              <span>{labels.fullRecord}</span>
              <ArrowFwd className="w-3.5 h-3.5" />
            </button>
          </div>
        </aside>
      )}

      {/* Accessible Non-3D & Keyboard Memorial Banner Index Drawer */}
      {indexOpen && (
        <div
          role="dialog"
          aria-label={labels.hallMemorials}
          data-ui-interactive="true"
          className="fixed z-35 bottom-20 left-1/2 -translate-x-1/2 w-[min(94vw,640px)] max-h-[55vh] overflow-y-auto bg-[#141312]/96 text-[#f3f0e8] border border-[#f3f0e8]/20 border-t-2 border-t-[#d4a66a]/70 rounded-sm p-4 shadow-2xl space-y-3 pointer-events-auto"
        >
          <div className="flex items-center justify-between pb-2 border-b border-[#f3f0e8]/14">
            <span className="text-xs font-mono-archival text-[#d4a66a]">{labels.hallMemorials}</span>
            <button
              type="button"
              onClick={() => setIndexOpen(false)}
              className="p-1.5 text-[#c4bdb2] hover:text-[#f3f0e8] cursor-pointer"
              aria-label={labels.hideControls}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {remembrance.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => selectBannerByIdRef.current?.(entry.id)}
                className={`text-start p-3 rounded-sm border transition-colors cursor-pointer space-y-1 ${
                  entry.id === focusedMemorialId
                    ? 'border-[#d4a66a] bg-[#211d1a]'
                    : 'border-[#f3f0e8]/15 bg-[#1d1b1a] hover:border-[#d4a66a]/60'
                }`}
              >
                <div className="text-[10px] font-mono-archival text-[#d4a66a]">
                  {entry.accessionCode} · {formatShahanshahiDate(entry.dateIso, locale)}
                </div>
                <div className="font-editorial text-lg text-[#f3f0e8]">
                  {dir === 'rtl' ? entry.fullNameFa : entry.fullName}
                </div>
                <div className="text-xs text-[#aaa398]">
                  {dir === 'rtl' ? entry.cityFa : entry.city}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Persistent Bottom Navigation & Controls Bar */}
      <div
        data-ui-interactive="true"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center w-[min(94vw,920px)] pointer-events-none"
      >
        <div className="pointer-events-auto mb-1.5 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            aria-expanded={dockOpen}
            className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-[#f3f0e8] bg-[#141313]/92 border border-[#f3f0e8]/20 rounded-sm hover:bg-[#232121] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {dockOpen ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            <span>{dockOpen ? labels.hideControls : labels.showControls}</span>
          </button>

          <button
            type="button"
            onClick={() => setIndexOpen((v) => !v)}
            aria-expanded={indexOpen}
            data-testid="hall-memorials-toggle"
            className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-[#f3f0e8] bg-[#141313]/92 border border-[#d4a66a]/45 rounded-sm hover:bg-[#232121] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <List className="w-3 h-3 text-[#d4a66a]" />
            <span>{labels.hallMemorials} ({remembrance.length})</span>
          </button>

          {remembrance.length > 0 && (
            <button
              type="button"
              onClick={handleCloseUpTour}
              data-testid="tour-flags-closeup"
              className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-[#f3f0e8] bg-[#122422]/94 border border-[#0b9487]/65 rounded-sm hover:bg-[#163330] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <img
                src="/assets/aistudio/image_0a267939.png"
                alt=""
                aria-hidden="true"
                className="w-3.5 h-3.5 object-contain rounded-full"
              />
              <span>{labels.tourFlags}</span>
            </button>
          )}
        </div>

        {dockOpen && (
          <div className="pointer-events-auto w-full bg-[#121112]/94 border border-[#f3f0e8]/18 rounded-sm px-3 sm:px-4 py-2 text-[#f3f0e8] flex flex-wrap items-center justify-between gap-2 shadow-xl">
            <div className="flex items-center gap-1 flex-wrap" role="navigation" aria-label="Hall chapters">
              {chapters.map((ch) => (
                <button
                  key={ch.index}
                  type="button"
                  disabled={interactionMode !== 'exploring'}
                  onClick={() => onJumpToChapter(ch.targetProgress)}
                  className={`px-2.5 py-1 text-[11px] sm:text-xs rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 ${
                    activeChapter === ch.index
                      ? 'bg-[#762f32] text-[#f3f0e8] font-medium'
                      : 'bg-[#1d1c1d] text-[#c4bdb2] hover:text-[#f3f0e8]'
                  }`}
                >
                  {ch.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportGlb}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] sm:text-xs font-medium bg-[#f3f0e8] text-[#171918] rounded-sm hover:bg-[#e2ddd2] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{labels.exportModel}</span>
            </button>
          </div>
        )}
      </div>
    </>
  );
};
