import type { BannerSlotSpec, CircleObstacle } from './hallDimensions';
import { HALL_CONSTANTS } from './hallDimensions';

export type InteractionMode =
  | 'exploring'
  | 'approaching'
  | 'memorial-focused'
  | 'returning';

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface BannerTarget {
  memorialId: string;
  spec: BannerSlotSpec;
  centerWorld: Vec3Like;
}

export interface SavedJourneyState {
  cameraPos: Vec3Like;
  lookAt: Vec3Like;
  scrollY: number;
  scrollProgress: number;
}

export interface CameraPose {
  position: Vec3Like;
  lookAt: Vec3Like;
}

export interface TransitionPlan {
  waypointsPos: Vec3Like[];
  waypointsLook: Vec3Like[];
  durationSec: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Evaluates a quadratic or cubic Bezier over an array of control points (2 or 3 points).
 */
export function evaluatePathPoints(points: Vec3Like[], tRaw: number): Vec3Like {
  const t = Math.max(0, Math.min(1, tRaw));
  if (points.length === 0) return { x: 0, y: HALL_CONSTANTS.HUMAN_EYE_HEIGHT, z: 0 };
  if (points.length === 1) return { ...points[0] };
  if (points.length === 2) {
    return {
      x: lerp(points[0].x, points[1].x, t),
      y: lerp(points[0].y, points[1].y, t),
      z: lerp(points[0].z, points[1].z, t),
    };
  }
  // Quadratic Bezier across 3 control points
  const u = 1 - t;
  const p0 = points[0];
  const p1 = points[1];
  const p2 = points[2];
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
    z: u * u * p0.z + 2 * u * t * p1.z + t * t * p2.z,
  };
}

/**
 * Pushes a camera XZ point safely outside any column obstacle radius + camera clearance
 * and clamps within the interior enclosure bounds.
 */
export function clampPointOutOfObstacles(
  point: Vec3Like,
  obstacles: CircleObstacle[],
  clearance: number = HALL_CONSTANTS.CAMERA_COLLISION_RADIUS,
): Vec3Like {
  let x = point.x;
  let z = point.z;
  const y = Math.max(0.85, Math.min(HALL_CONSTANTS.WALL_HEIGHT - 1.2, point.y));

  // Clamp inside outer bounds of palace + north plaza
  const maxX = HALL_CONSTANTS.HALF_HALL - HALL_CONSTANTS.WALL_THICKNESS * 0.5 - 0.8;
  x = Math.max(-maxX, Math.min(maxX, x));
  z = Math.max(HALL_CONSTANTS.SOUTH_WALL_Z + 1.8, Math.min(14.5, z));

  for (const obs of obstacles) {
    const minDist = obs.radius + clearance;
    const dx = x - obs.x;
    const dz = z - obs.z;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        x = obs.x + (dx / dist) * minDist;
        z = obs.z + (dz / dist) * minDist;
      } else {
        x = obs.x + minDist;
      }
    }
  }

  return { x, y, z };
}

/**
 * Computes the dignified close-up camera pose in front of a banner with a slight
 * natural perspective offset so the fabric and surrounding stone remain palpable.
 */
export function computeBannerCloseupPose(
  target: BannerTarget,
  obstacles: CircleObstacle[],
  viewportAspect = 1.6,
): CameraPose {
  const { spec, centerWorld } = target;
  // Frame full height of banner (bronze rod -> woven portrait -> lower name band) with clear margins
  const distance = viewportAspect < 0.85 ? 4.35 : 3.65;

  // Tangent perpendicular to normal in XZ for slight ~9-degree respectful perspective offset
  const tangentX = spec.normalZ;
  const tangentZ = -spec.normalX;
  const perspectiveSign = spec.x < 0 ? 1 : -1;
  const lateralOffset = 0.28 * perspectiveSign;

  const rawCamPos: Vec3Like = {
    x: centerWorld.x + spec.normalX * distance + tangentX * lateralOffset,
    y: Math.max(1.75, centerWorld.y - 0.12),
    z: centerWorld.z + spec.normalZ * distance + tangentZ * perspectiveSign * 0.28,
  };

  const safeCamPos = clampPointOutOfObstacles(rawCamPos, obstacles, 0.5);

  return {
    position: safeCamPos,
    lookAt: {
      x: centerWorld.x,
      y: centerWorld.y + 0.04,
      z: centerWorld.z,
    },
  };
}

/**
 * Computes a collision-free approach path between `from` and `to` using a safe aisle midpoint.
 */
export function buildCollisionSafePath(
  from: CameraPose,
  to: CameraPose,
  obstacles: CircleObstacle[],
): TransitionPlan {
  // Check if midpoint between from & to intersects any column; if so nudge into nearest clear nave/aisle
  const rawMidPos: Vec3Like = {
    x: (from.position.x + to.position.x) * 0.5,
    y: (from.position.y + to.position.y) * 0.5 + 0.08,
    z: (from.position.z + to.position.z) * 0.5,
  };

  // Pull slightly toward center aisle if moving across columns in Z
  const dx = Math.abs(to.position.x - from.position.x);
  const dz = Math.abs(to.position.z - from.position.z);
  if (dz > 5.0 && dx < 10.0) {
    // Steer midpoint smoothly toward clear central aisle around x = 0 or +/-6.25
    const aisleAnchor = Math.abs(to.position.x) > 6.5 ? Math.sign(to.position.x) * 6.25 : 0;
    rawMidPos.x = lerp(rawMidPos.x, aisleAnchor, 0.45);
  }

  const safeMidPos = clampPointOutOfObstacles(rawMidPos, obstacles, 0.65);
  const midLook: Vec3Like = {
    x: (from.lookAt.x + to.lookAt.x) * 0.5,
    y: (from.lookAt.y + to.lookAt.y) * 0.5,
    z: (from.lookAt.z + to.lookAt.z) * 0.5,
  };

  const dist = Math.hypot(
    to.position.x - from.position.x,
    to.position.y - from.position.y,
    to.position.z - from.position.z,
  );
  const durationSec = Math.max(0.62, Math.min(1.15, 0.52 + dist * 0.022));

  return {
    waypointsPos: [from.position, safeMidPos, to.position],
    waypointsLook: [from.lookAt, midLook, to.lookAt],
    durationSec,
  };
}

/**
 * Deterministic finite-state controller managing:
 * 'exploring' -> 'approaching' -> 'memorial-focused' -> 'returning' -> 'exploring'
 */
export class MemorialCameraStateMachine {
  private mode: InteractionMode = 'exploring';
  private selectedId: string | null = null;
  private savedState: SavedJourneyState | null = null;
  private plan: TransitionPlan | null = null;
  private progress = 0;

  public getMode(): InteractionMode {
    return this.mode;
  }

  public getSelectedMemorialId(): string | null {
    return this.selectedId;
  }

  public getSavedJourneyState(): SavedJourneyState | null {
    return this.savedState;
  }

  public isScrollLocked(): boolean {
    return this.mode !== 'exploring';
  }

  public selectBanner(
    target: BannerTarget,
    currentPose: CameraPose,
    currentScrollY: number,
    currentScrollProgress: number,
    obstacles: CircleObstacle[],
    viewportAspect: number,
    prefersReducedMotion: boolean,
  ): CameraPose | null {
    // Record exploration origin ONLY when coming from 'exploring' (switching banners preserves origin!)
    if (this.mode === 'exploring' || !this.savedState) {
      this.savedState = {
        cameraPos: { ...currentPose.position },
        lookAt: { ...currentPose.lookAt },
        scrollY: currentScrollY,
        scrollProgress: currentScrollProgress,
      };
    }

    this.selectedId = target.memorialId;
    const goalPose = computeBannerCloseupPose(target, obstacles, viewportAspect);

    if (prefersReducedMotion) {
      this.mode = 'memorial-focused';
      this.plan = null;
      this.progress = 1;
      return goalPose;
    }

    this.plan = buildCollisionSafePath(currentPose, goalPose, obstacles);
    this.progress = 0;
    this.mode = 'approaching';
    return null;
  }

  public recomputeTargetForResize(
    target: BannerTarget,
    obstacles: CircleObstacle[],
    viewportAspect: number,
  ): CameraPose | null {
    if (this.mode !== 'memorial-focused' || target.memorialId !== this.selectedId) {
      return null;
    }
    return computeBannerCloseupPose(target, obstacles, viewportAspect);
  }

  public beginReturn(
    currentPose: CameraPose,
    obstacles: CircleObstacle[],
    prefersReducedMotion: boolean,
  ): SavedJourneyState | null {
    if (this.mode === 'exploring' || !this.savedState) {
      this.selectedId = null;
      this.mode = 'exploring';
      return null;
    }

    const goal: CameraPose = {
      position: { ...this.savedState.cameraPos },
      lookAt: { ...this.savedState.lookAt },
    };

    if (prefersReducedMotion) {
      const restored = this.savedState;
      this.mode = 'exploring';
      this.selectedId = null;
      this.plan = null;
      this.savedState = null;
      return restored;
    }

    this.plan = buildCollisionSafePath(currentPose, goal, obstacles);
    this.progress = 0;
    this.mode = 'returning';
    return null;
  }

  /**
   * Advances transition timer. Returns active pose while transitioning, or signals
   * completion events so UI can reveal/hide the memorial panel cleanly.
   */
  public step(dt: number): {
    pose: CameraPose | null;
    arrivedAtMemorial: string | null;
    finishedReturn: SavedJourneyState | null;
  } {
    if (!this.plan || (this.mode !== 'approaching' && this.mode !== 'returning')) {
      return { pose: null, arrivedAtMemorial: null, finishedReturn: null };
    }

    const safeDt = Math.max(0.001, Math.min(dt, 0.35));
    this.progress = Math.min(1, this.progress + safeDt / this.plan.durationSec);
    const eased = easeInOutCubic(this.progress);

    const pose: CameraPose = {
      position: evaluatePathPoints(this.plan.waypointsPos, eased),
      lookAt: evaluatePathPoints(this.plan.waypointsLook, eased),
    };

    if (this.progress >= 1) {
      if (this.mode === 'approaching') {
        this.mode = 'memorial-focused';
        this.plan = null;
        return { pose, arrivedAtMemorial: this.selectedId, finishedReturn: null };
      } else if (this.mode === 'returning') {
        const restored = this.savedState;
        this.mode = 'exploring';
        this.selectedId = null;
        this.plan = null;
        this.savedState = null;
        return { pose, arrivedAtMemorial: null, finishedReturn: restored };
      }
    }

    return { pose, arrivedAtMemorial: null, finishedReturn: null };
  }
}
