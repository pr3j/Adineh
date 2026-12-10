/**
 * Central architectural specification for ADINEH's reconstruction of the
 * Hall of the Hundred Columns (Throne Hall / کاخ صد ستون) at Persepolis.
 *
 * Scale convention: 1 Three.js unit = 1 metre.
 *
 * Documented vs Reconstructed notes (archaeological honesty rule):
 * - Documented footprint: Square main hypostyle hall ~68.5m x 68.5m with 10 rows x 10 columns = 100 columns.
 * - Documented portico: Northern portico with 16 columns (2 rows x 8 columns) flanked by anta piers & bull colossi.
 * - Documented doorways: Two monumental stone doorways on each of the four perimeter walls (8 portals total).
 * - Documented interior column height: ~13.5m to 14.0m (stouter than Apadana's ~19m columns), with bell base,
 *   discoid torus, fluted shaft, floral palm/volute transition, and opposing double-bull protome capital.
 * - Plausible architectural reconstruction (exact roof framing not preserved archaeologically):
 *   Primary longitudinal cedar architraves seated in double-bull cradles, secondary transverse rafters,
 *   and coffered timber roof decking with subtle high perimeter clerestory light inlets and open portico light.
 */

export const HALL_CONSTANTS = {
  // Main square hall dimensions (metres)
  HALL_SIZE: 68.5,
  HALF_HALL: 34.25,
  NORTH_WALL_Z: -12.0,
  SOUTH_WALL_Z: -80.5, // -12.0 - 68.5 = -80.5 (exact 68.5m x 68.5m square!)
  WALL_THICKNESS: 3.0,
  WALL_HEIGHT: 14.5,

  // Interior 10 x 10 column grid
  GRID_COUNT: 10,
  COLUMN_SPACING: 6.25, // 9 bays * 6.25m = 56.25m -> 6.125m perimeter aisle each side
  GRID_START_X: -28.125, // -4.5 * 6.25
  GRID_FIRST_ROW_Z: -18.125, // NORTH_WALL_Z - 6.125

  // Northern Portico (2 rows x 8 columns = 16 columns)
  PORTICO_ROWS: 2,
  PORTICO_COLS: 8,
  PORTICO_ROW_Z: [-1.8, -7.2] as const,
  PORTICO_COL_X: [-21.875, -15.625, -9.375, -3.125, 3.125, 9.375, 15.625, 21.875] as const,
  PORTICO_ANTAE_X: 28.125,

  // Column vertical anatomy (metres, total height ~14.0m)
  COL_PLINTH_H: 0.56,
  COL_BELL_H: 0.82,
  COL_TORUS_H: 0.30,
  COL_SHAFT_H: 9.02, // up to y = 10.70m
  COL_FLORAL_H: 1.05, // up to y = 11.75m
  COL_VOLUTE_H: 0.85, // up to y = 12.60m
  COL_BULL_H: 1.40, // saddle seat at y = 13.55m, horns peak at ~14.0m
  COL_SADDLE_Y: 13.55,
  COL_SHAFT_RADIUS_BOTTOM: 0.56,
  COL_SHAFT_RADIUS_TOP: 0.50,

  // Timber roof elevations
  PRIMARY_BEAM_Y: 13.90,
  SECONDARY_RAFTER_Y: 14.52,
  ROOF_DECK_Y: 15.05,

  // Monumental doorway portals (2 per wall)
  DOORWAY_CENTERS_X: [-6.25, 6.25] as const, // Between central aisle columns!
  SIDE_DOORWAY_CENTERS_Z: [-36.875, -55.625] as const,
  DOORWAY_WIDTH: 3.4,
  DOORWAY_HEIGHT: 7.4,

  // Human-scale camera parameters
  HUMAN_EYE_HEIGHT: 1.72,
  CAMERA_COLLISION_RADIUS: 0.55,
  COLUMN_COLLISION_RADIUS: 0.92,
} as const;

export interface Point2D {
  x: number;
  z: number;
}

export interface CircleObstacle {
  x: number;
  z: number;
  radius: number;
}

export interface BoxObstacle {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface BannerSlotSpec {
  slotIndex: number;
  x: number;
  y: number; // mount rod center Y
  z: number;
  yaw: number; // Y rotation so local +Z faces into walkable visitor path
  normalX: number;
  normalZ: number;
  anchorColumnX: number;
  anchorColumnZ: number;
  width: number;
  height: number;
}

/**
 * Generates all 100 interior column coordinates (10 x 10 grid).
 */
export function getInteriorColumnPositions(): Point2D[] {
  const positions: Point2D[] = [];
  for (let r = 0; r < HALL_CONSTANTS.GRID_COUNT; r++) {
    const z = HALL_CONSTANTS.GRID_FIRST_ROW_Z - r * HALL_CONSTANTS.COLUMN_SPACING;
    for (let c = 0; c < HALL_CONSTANTS.GRID_COUNT; c++) {
      const x = HALL_CONSTANTS.GRID_START_X + c * HALL_CONSTANTS.COLUMN_SPACING;
      positions.push({ x, z });
    }
  }
  return positions;
}

/**
 * Generates all 16 Northern Portico column coordinates (2 rows x 8 columns).
 */
export function getPorticoColumnPositions(): Point2D[] {
  const positions: Point2D[] = [];
  for (const z of HALL_CONSTANTS.PORTICO_ROW_Z) {
    for (const x of HALL_CONSTANTS.PORTICO_COL_X) {
      positions.push({ x, z });
    }
  }
  return positions;
}

/**
 * Returns all circular column obstacles (100 interior + 16 portico = 116 columns).
 */
export function getAllColumnObstacles(): CircleObstacle[] {
  return [...getInteriorColumnPositions(), ...getPorticoColumnPositions()].map((p) => ({
    x: p.x,
    z: p.z,
    radius: HALL_CONSTANTS.COLUMN_COLLISION_RADIUS,
  }));
}

/**
 * Computes data-driven hanging memorial banner slots anchored physically onto interior
 * palace columns facing inward toward the visitor procession aisles at ~1.7m-4.8m eye comfort.
 */
export function computeBannerSlotSpec(slotIndex: number): BannerSlotSpec {
  // Unique column per flag covering all 100 interior columns (10 rows x 10 cols: +/-3.125..+/-28.125)
  const rowOrder = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 0, 0, 9, 9];
  const aisleRadii = [3.125, 9.375, 15.625, 21.875, 28.125];
  const rowIdx = rowOrder[slotIndex % rowOrder.length];
  const side = slotIndex % 2 === 0 ? -1 : 1; // -1 left side, +1 right side
  const depthTier = Math.floor(slotIndex / rowOrder.length);

  const colX = side * aisleRadii[depthTier % aisleRadii.length];
  const colZ = HALL_CONSTANTS.GRID_FIRST_ROW_Z - rowIdx * HALL_CONSTANTS.COLUMN_SPACING;

  // Forged bronze standard projects ~1.15m inward toward the visitor nave
  const armOffsetX = -side * 1.15;
  const armOffsetZ = 0.72;
  const x = colX + armOffsetX;
  const z = colZ + armOffsetZ;

  // Banner faces diagonally inward toward central procession axis (+Z / center)
  const yaw = side === -1 ? 0.54 : -0.54;
  const normalX = Math.sin(yaw);
  const normalZ = Math.cos(yaw);

  return {
    slotIndex,
    x,
    y: 4.58, // Top bronze rod height -> banner cloth center ~2.92m, bottom weighted hem ~1.26m
    z,
    yaw,
    normalX,
    normalZ,
    anchorColumnX: colX,
    anchorColumnZ: colZ,
    width: 1.72,
    height: 3.16,
  };
}

export interface HallWalkthroughWaypoints {
  camera: Array<{ x: number; y: number; z: number }>;
  lookAt: Array<{ x: number; y: number; z: number }>;
}

/**
 * Architectural walkthrough spline entering via the Right North Monumental Portal (X = +6.25, Z = -12.0),
 * gliding down the central 100-column nave flanked by memorial flags & braziers, exiting via the Right South
 * Monumental Portal (X = +6.25, Z = -80.5), and emerging onto the sunlit Southern Sacred Terrace
 * facing the Atashdan fire altar, Lion & Sun middle symbol, Faravahar on top, Derafsh Kaviani & Shahbaz flags, and Rising Sun.
 */
export function getHallWalkthroughWaypoints(): HallWalkthroughWaypoints {
  return {
    camera: [
      { x: 0.0, y: 1.85, z: 14.8 },     // 0: Courtyard framing 18/19 or 8/9 stele, guardian bulls & Portico
      { x: 6.25, y: 1.74, z: 3.2 },     // 1: Aligned cleanly on Right Portico bay (x = +6.25)
      { x: 6.25, y: 1.72, z: -12.0 },   // 2: Entering directly through Right North Monumental Portal
      { x: 6.25, y: 1.72, z: -21.25 },  // 3: Entering cross-aisle between interior rows 0 & 1
      { x: 3.125, y: 1.72, z: -21.25 }, // 4: Midpoint of wide cross-aisle (3.125m clear of +/-3.125 rows)
      { x: 0.0, y: 1.72, z: -21.25 },   // 5: Entering central colonnade nave (X = 0)
      { x: 0.0, y: 1.72, z: -44.0 },    // 6: Heart of 68.5m hall beside hanging memorial flags & braziers
      { x: 0.0, y: 1.72, z: -65.0 },    // 7: Reaching southern cross-aisle (between rows 7 & 8)
      { x: 3.125, y: 1.72, z: -65.0 },  // 8: Turning right across southern aisle toward Right South Portal
      { x: 6.25, y: 1.72, z: -65.0 },   // 9: Aligned onto Right South Portal axis (X = +6.25)
      { x: 6.25, y: 1.74, z: -80.5 },   // 10: Passing directly through Right South Monumental Portal
      { x: 3.4, y: 1.86, z: -83.8 },    // 11: Stepping out onto the Southern Sacred Terrace
      { x: 0.0, y: 1.98, z: -85.0 },    // 12: Centered vista framing Atashdan, Middle Lion & Sun, Top Faravahar, Flanking Flags & Sun
    ],
    lookAt: [
      { x: 0.0, y: 3.6, z: -2.0 },
      { x: 6.25, y: 3.2, z: -12.0 },
      { x: 5.5, y: 3.2, z: -22.0 },
      { x: 2.0, y: 3.4, z: -26.5 },
      { x: 0.0, y: 3.4, z: -32.0 },
      { x: 0.0, y: 3.5, z: -44.0 },
      { x: 0.0, y: 3.5, z: -60.0 },
      { x: 2.5, y: 3.3, z: -70.0 },
      { x: 5.2, y: 3.2, z: -74.0 },
      { x: 6.25, y: 3.1, z: -86.0 },
      { x: 5.2, y: 3.2, z: -92.0 },
      { x: 1.4, y: 3.7, z: -98.0 },
      { x: 0.0, y: 4.15, z: -102.5 },
    ],
  };
}

/**
 * Checks whether a horizontal (x, z) point collides with solid North/South mudbrick wall piers
 * (returning false when cleanly passing through the two +/-6.25 doorway openings).
 */
export function pointIntersectsNorthOrSouthWall(x: number, z: number, margin = 0.45): boolean {
  const halfT = HALL_CONSTANTS.WALL_THICKNESS * 0.5 + margin;
  const nearNorthWall = Math.abs(z - HALL_CONSTANTS.NORTH_WALL_Z) <= halfT;
  const nearSouthWall = Math.abs(z - HALL_CONSTANTS.SOUTH_WALL_Z) <= halfT;
  if (!nearNorthWall && !nearSouthWall) return false;

  const halfDoorOpen = HALL_CONSTANTS.DOORWAY_WIDTH * 0.5 - margin;
  const inDoorway = HALL_CONSTANTS.DOORWAY_CENTERS_X.some((dx) => Math.abs(x - dx) <= halfDoorOpen);
  return !inDoorway;
}

