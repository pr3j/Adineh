import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  HALL_CONSTANTS,
  computeBannerSlotSpec,
  getAllColumnObstacles,
  getHallWalkthroughWaypoints,
  getInteriorColumnPositions,
  getPorticoColumnPositions,
  pointIntersectsNorthOrSouthWall,
} from './hallDimensions';
import { SharedWindController } from './windController';
import {
  MemorialCameraStateMachine,
  clampPointOutOfObstacles,
  computeBannerCloseupPose,
  type BannerTarget,
} from './cameraInteraction';

test('Hall of the Hundred Columns dimensions match exact 68.5m x 68.5m square and 100 + 16 columns', () => {
  const interior = getInteriorColumnPositions();
  const portico = getPorticoColumnPositions();
  const obstacles = getAllColumnObstacles();

  assert.equal(interior.length, 100);
  assert.equal(portico.length, 16);
  assert.equal(obstacles.length, 116);

  const hallDepth = Math.abs(HALL_CONSTANTS.SOUTH_WALL_Z - HALL_CONSTANTS.NORTH_WALL_Z);
  assert.equal(hallDepth, HALL_CONSTANTS.HALL_SIZE);

  // Every interior column sits well inside the 68.5m enclosure bounds
  for (const col of interior) {
    assert.ok(Math.abs(col.x) < HALL_CONSTANTS.HALF_HALL);
    assert.ok(col.z < HALL_CONSTANTS.NORTH_WALL_Z && col.z > HALL_CONSTANTS.SOUTH_WALL_Z);
  }
});

test('Walkthrough camera curve enters and exits via Right Portals (x = +6.25) and clears all 116 columns and wall piers', () => {
  const obstacles = getAllColumnObstacles();
  const waypoints = getHallWalkthroughWaypoints();
  const curve = new THREE.CatmullRomCurve3(
    waypoints.camera.map((p) => new THREE.Vector3(p.x, p.y, p.z)),
    false,
    'catmullrom',
    0.35,
  );

  let passedNorthRightDoor = false;
  let passedSouthRightDoor = false;

  for (let i = 0; i <= 140; i++) {
    const t = i / 140;
    const pt = curve.getPointAt(t);
    assert.equal(
      pointIntersectsNorthOrSouthWall(pt.x, pt.z, 0.3),
      false,
      `Camera at t=${t.toFixed(2)} (${pt.x.toFixed(2)}, ${pt.z.toFixed(2)}) hit wall pier`,
    );
    if (Math.abs(pt.z - HALL_CONSTANTS.NORTH_WALL_Z) < 1.2 && pt.x > 4.8) {
      passedNorthRightDoor = true;
    }
    if (Math.abs(pt.z - HALL_CONSTANTS.SOUTH_WALL_Z) < 1.2 && pt.x > 4.8) {
      passedSouthRightDoor = true;
    }
    for (const obs of obstacles) {
      const dist = Math.hypot(pt.x - obs.x, pt.z - obs.z);
      assert.ok(
        dist > obs.radius + 0.35,
        `Camera at t=${t.toFixed(2)} clipped column at (${obs.x}, ${obs.z}), dist=${dist.toFixed(2)}`,
      );
    }
  }

  assert.equal(passedNorthRightDoor, true, 'Expected walkthrough to enter via Right North doorway');
  assert.equal(passedSouthRightDoor, true, 'Expected walkthrough to exit via Right South doorway');

  // Verify all 100 interior columns get a unique memorial banner slot (1 per column) and clear every column cylinder
  const seenColumns = new Set<string>();
  for (let slot = 0; slot < 100; slot++) {
    const spec = computeBannerSlotSpec(slot);
    const colKey = `${spec.anchorColumnX.toFixed(2)},${spec.anchorColumnZ.toFixed(2)}`;
    assert.equal(
      seenColumns.has(colKey),
      false,
      `Duplicate memorial flag on column (${colKey}) at slot ${slot}`,
    );
    seenColumns.add(colKey);
    for (const obs of obstacles) {
      const dist = Math.hypot(spec.x - obs.x, spec.z - obs.z);
      assert.ok(dist > 1.0, `Flag slot ${slot} clipped column (${obs.x}, ${obs.z})`);
    }
  }
  assert.equal(seenColumns.size, 100);
});

test('SharedWindController reacts smoothly across slow/fast scroll speeds, never spikes phase backward, activates sprint clouds, and decays on idle', () => {
  const wind = new SharedWindController();

  // Baseline frame
  const base = wind.update(0, 0.016, false);
  assert.ok(base.intensity >= 0.10 && base.intensity <= 0.16);
  assert.equal(base.sprintCloudFactor, 0);

  // Strong forward scroll increases wind intensity cleanly toward bounded cap (<= 0.86) and activates sprint clouds
  let forwardState = base;
  let prevPhase = base.windPhase;
  for (let i = 1; i <= 25; i++) {
    forwardState = wind.update(i * 55, 0.016, false);
    assert.ok(forwardState.windPhase > prevPhase, 'windPhase must advance strictly monotonically');
    prevPhase = forwardState.windPhase;
  }
  assert.equal(forwardState.direction, 1);
  assert.equal(forwardState.worldWindZ, -1);
  assert.ok(forwardState.intensity > 0.50);
  assert.ok(forwardState.intensity <= 0.86);
  assert.ok(forwardState.sprintCloudFactor > 0.25);

  // Strong reverse scroll smoothly flips direction to -1 and worldWindZ to +1 while windPhase keeps increasing
  let reverseState = forwardState;
  for (let i = 1; i <= 25; i++) {
    reverseState = wind.update(1375 - i * 55, 0.016, false);
    assert.ok(reverseState.windPhase > prevPhase, 'windPhase must never reverse when scroll reverses');
    prevPhase = reverseState.windPhase;
  }
  assert.equal(reverseState.direction, -1);
  assert.equal(reverseState.worldWindZ, 1);
  assert.ok(reverseState.intensity <= 0.86);

  // Idle scroll decays smoothly back toward living ambient baseline (0.12) and dissipates sprint clouds
  let calmState = reverseState;
  for (let i = 0; i < 80; i++) {
    calmState = wind.update(0, 0.05, false);
  }
  assert.ok(calmState.intensity <= 0.15 && calmState.intensity >= 0.10);
  assert.ok(calmState.sprintCloudFactor < 0.05);
});

test('MemorialCameraStateMachine handles full focus/switch/return cycle and keeps camera outside column obstacles', () => {
  const obstacles = getAllColumnObstacles();
  const machine = new MemorialCameraStateMachine();

  assert.equal(machine.getMode(), 'exploring');
  assert.equal(machine.isScrollLocked(), false);

  const specA = computeBannerSlotSpec(0);
  const specB = computeBannerSlotSpec(3);

  const targetA: BannerTarget = {
    memorialId: 'mem-a',
    spec: specA,
    centerWorld: { x: specA.x, y: 2.92, z: specA.z },
  };
  const targetB: BannerTarget = {
    memorialId: 'mem-b',
    spec: specB,
    centerWorld: { x: specB.x, y: 2.92, z: specB.z },
  };

  // Close-up pose respects mobile vs desktop distance and clears all obstacles
  const desktopCloseup = computeBannerCloseupPose(targetA, obstacles, 1.6);
  const mobileCloseup = computeBannerCloseupPose(targetA, obstacles, 0.46);
  const desktopDist = Math.hypot(
    desktopCloseup.position.x - targetA.centerWorld.x,
    desktopCloseup.position.z - targetA.centerWorld.z,
  );
  const mobileDist = Math.hypot(
    mobileCloseup.position.x - targetA.centerWorld.x,
    mobileCloseup.position.z - targetA.centerWorld.z,
  );
  assert.ok(mobileDist > desktopDist);

  // Direct clamp test near column center pushes camera safely outside column radius
  const clamped = clampPointOutOfObstacles(
    { x: obstacles[0].x + 0.05, y: 1.72, z: obstacles[0].z },
    obstacles,
  );
  const radialDist = Math.hypot(clamped.x - obstacles[0].x, clamped.z - obstacles[0].z);
  assert.ok(radialDist >= obstacles[0].radius + HALL_CONSTANTS.CAMERA_COLLISION_RADIUS - 0.01);

  const startPose = {
    position: { x: 0, y: 1.72, z: -20 },
    lookAt: { x: 0, y: 2.4, z: -34 },
  };

  // Select banner A from scrollY = 1420, scrollProgress = 0.42
  machine.selectBanner(targetA, startPose, 1420, 0.42, obstacles, 1.6, false);
  assert.equal(machine.getMode(), 'approaching');
  assert.equal(machine.isScrollLocked(), true);

  // Step until arrival
  let lastArrival: string | null = null;
  let currentPose = startPose;
  for (let i = 0; i < 40; i++) {
    const res = machine.step(0.08);
    if (res.pose) currentPose = res.pose;
    if (res.arrivedAtMemorial) {
      lastArrival = res.arrivedAtMemorial;
      break;
    }
  }
  assert.equal(lastArrival, 'mem-a');
  assert.equal(machine.getMode(), 'memorial-focused');

  // Switch straight to banner B: saved journey origin (1420, 0.42) MUST remain preserved!
  machine.selectBanner(targetB, currentPose, 9999, 0.99, obstacles, 1.6, false);
  assert.equal(machine.getMode(), 'approaching');
  assert.equal(machine.getSavedJourneyState()?.scrollY, 1420);
  assert.equal(machine.getSavedJourneyState()?.scrollProgress, 0.42);

  for (let i = 0; i < 40; i++) {
    const res = machine.step(0.08);
    if (res.pose) currentPose = res.pose;
    if (res.arrivedAtMemorial) break;
  }
  assert.equal(machine.getMode(), 'memorial-focused');
  assert.equal(machine.getSelectedMemorialId(), 'mem-b');

  // Exit focus -> return cleanly restores scrollY = 1420 & scrollProgress = 0.42
  machine.beginReturn(currentPose, obstacles, false);
  assert.equal(machine.getMode(), 'returning');
  let restoredScrollY = -1;
  for (let i = 0; i < 40; i++) {
    const res = machine.step(0.08);
    if (res.finishedReturn) {
      restoredScrollY = res.finishedReturn.scrollY;
      break;
    }
  }
  assert.equal(restoredScrollY, 1420);
  assert.equal(machine.getMode(), 'exploring');
  assert.equal(machine.isScrollLocked(), false);

  // Reduced motion jumps straight to focused and straight back to restored pose
  const immGoal = machine.selectBanner(targetA, startPose, 600, 0.25, obstacles, 1.6, true);
  assert.ok(immGoal !== null);
  assert.equal(machine.getMode(), 'memorial-focused');
  const immBack = machine.beginReturn(immGoal!, obstacles, true);
  assert.equal(immBack?.scrollY, 600);
  assert.equal(machine.getMode(), 'exploring');
});
