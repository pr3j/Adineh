import * as THREE from 'three';
import {
  HALL_CONSTANTS,
  getInteriorColumnPositions,
  getPorticoColumnPositions,
} from './hallDimensions';
import {
  createColumnAnatomyGeometries,
  createStoneAndTimberMaterials,
  type ColumnAnatomyGeometries,
  type StoneMaterialSet,
} from './columnAnatomy';

export interface HallArchitectureBundle {
  group: THREE.Group;
  materials: StoneMaterialSet;
  columnAnatomy: ColumnAnatomyGeometries;
  occluders: THREE.Object3D[];
  dispose: () => void;
}

/**
 * Builds a true Egyptian-Achaemenid concave cavetto cornice extrusion profile
 * (torus roll at base -> flaring concave cove -> flat crowning fillet).
 */
function createCavettoCorniceGeometry(width: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.14, 0);
  // Subtle torus roll molding
  shape.bezierCurveTo(0.22, 0.04, 0.22, 0.14, 0.14, 0.18);
  // Flaring concave cavetto curve
  shape.bezierCurveTo(0.16, 0.36, 0.30, 0.54, 0.44, 0.62);
  // Crowning fascia fillet
  shape.lineTo(0.44, 0.72);
  shape.lineTo(0, 0.72);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: false,
    curveSegments: 12,
  });
  // Center along X (extrusion depth) and shift onto doorway face Z
  geo.rotateY(Math.PI * 0.5);
  geo.translate(-width * 0.5, 0, depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Reconstructs the complete Persepolis Hall of the Hundred Columns (کاخ صد ستون):
 * - Genuine square 68.5m x 68.5m hypostyle interior hall (Z: -12.0 to -80.5, X: -34.25 to +34.25)
 * - 100 interior fluted limestone columns (10 x 10 grid, ~14m height) via InstancedMesh
 * - 16 Northern Portico columns (2 x 8) + Anta walls + Twin Guardian Bull Colossi + Stepped Dentil Frieze
 * - Enclosing perimeter mudbrick + recessed stone-framed blind-window niches + 8 monumental rosette-relief portals
 * - Historically plausible 3-tier cedar timber roof structure with bolster brackets & coffered ceiling deck
 * - Weathered ashlar limestone paving with grounded radial contact AO & subtle porphyry memorial inlay bands
 */
export function buildHallOfHundredColumns(
  scene: THREE.Scene,
  maxAniso: number,
  enableShadows: boolean,
): HallArchitectureBundle {
  const group = new THREE.Group();
  group.name = 'Hall_of_the_Hundred_Columns';

  const geometries: THREE.BufferGeometry[] = [];
  const materials = createStoneAndTimberMaterials(maxAniso);
  const columnAnatomy = createColumnAnatomyGeometries();

  // --- 1. Ancient Weathered Stone Paving Floor (Portico Plaza + 68.5m Square Hall + South Sacred Terrace) ---
  const floorGeo = new THREE.PlaneGeometry(140, 154, 1, 1);
  floorGeo.rotateX(-Math.PI / 2);
  floorGeo.translate(0, 0, -48);
  geometries.push(floorGeo);

  const floorMesh = new THREE.Mesh(floorGeo, materials.floorStone);
  floorMesh.name = 'Persepolis_Stone_Paving';
  floorMesh.receiveShadow = enableShadows;
  group.add(floorMesh);

  // Dressed Southern Sacred Terrace stone balustrade step overlooking the horizon
  const southTerraceRimGeo = new THREE.BoxGeometry(36, 0.36, 1.4);
  geometries.push(southTerraceRimGeo);
  const southTerraceRim = new THREE.Mesh(southTerraceRimGeo, materials.darkBasalt);
  southTerraceRim.position.set(0, 0.18, -108.5);
  southTerraceRim.receiveShadow = enableShadows;
  southTerraceRim.castShadow = enableShadows;
  group.add(southTerraceRim);

  // Dressed basalt terrace step & threshold plaza border welcoming visitors onto the Northern Portico
  const northStepGeo = new THREE.BoxGeometry(60, 0.24, 1.5);
  const plazaStepGeo = new THREE.BoxGeometry(64, 0.14, 1.4);
  geometries.push(northStepGeo, plazaStepGeo);

  const northStep = new THREE.Mesh(northStepGeo, materials.darkBasalt);
  northStep.position.set(0, 0.12, 1.4);
  northStep.receiveShadow = enableShadows;
  northStep.castShadow = enableShadows;
  group.add(northStep);

  const plazaStep = new THREE.Mesh(plazaStepGeo, materials.limestone);
  plazaStep.position.set(0, 0.07, 2.7);
  plazaStep.receiveShadow = enableShadows;
  group.add(plazaStep);

  // Subtle architectural crimson porphyry inlay border bands framing the central nave clear of doorways
  const naveInlayGeo = new THREE.BoxGeometry(0.18, 0.02, HALL_CONSTANTS.HALL_SIZE - 4.0);
  geometries.push(naveInlayGeo);
  [-3.65, 3.65].forEach((ix) => {
    const inlay = new THREE.Mesh(naveInlayGeo, materials.crimsonPorphyry);
    inlay.position.set(ix, 0.012, -46.25);
    inlay.receiveShadow = enableShadows;
    group.add(inlay);
  });

  // --- 2. Instanced 116 Columns (100 Interior Square Hall + 16 Northern Portico) + Grounded Contact AO ---
  const interiorCoords = getInteriorColumnPositions();
  const porticoCoords = getPorticoColumnPositions();
  const allColumns = [...interiorCoords, ...porticoCoords];
  const totalCols = allColumns.length; // 116

  const plinthInst = new THREE.InstancedMesh(columnAnatomy.plinth, materials.darkBasalt, totalCols);
  const bellInst = new THREE.InstancedMesh(columnAnatomy.bellAndTorus, materials.darkBasalt, totalCols);
  const shaftInst = new THREE.InstancedMesh(columnAnatomy.flutedShaft, materials.flutedShaft, totalCols);
  const floralInst = new THREE.InstancedMesh(columnAnatomy.floralVolutes, materials.carvedCapital, totalCols);
  const bullInst = new THREE.InstancedMesh(columnAnatomy.doubleBullCapital, materials.carvedCapital, totalCols);

  const aoPlaneGeo = new THREE.PlaneGeometry(3.4, 3.4);
  aoPlaneGeo.rotateX(-Math.PI / 2);
  geometries.push(aoPlaneGeo);
  const aoInst = new THREE.InstancedMesh(aoPlaneGeo, materials.contactShadow, totalCols);

  [plinthInst, bellInst, shaftInst, floralInst, bullInst].forEach((inst) => {
    inst.castShadow = enableShadows;
    inst.receiveShadow = enableShadows;
    inst.frustumCulled = false;
    group.add(inst);
  });
  aoInst.frustumCulled = false;
  aoInst.renderOrder = 1;
  group.add(aoInst);

  const dummy = new THREE.Object3D();
  allColumns.forEach((col, i) => {
    dummy.position.set(col.x, 0, col.z);
    const isPortico = i >= interiorCoords.length;
    dummy.rotation.set(0, isPortico ? Math.PI * 0.5 : 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();

    plinthInst.setMatrixAt(i, dummy.matrix);
    bellInst.setMatrixAt(i, dummy.matrix);
    shaftInst.setMatrixAt(i, dummy.matrix);
    floralInst.setMatrixAt(i, dummy.matrix);
    bullInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(col.x, 0.015, col.z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    aoInst.setMatrixAt(i, dummy.matrix);
  });

  [plinthInst, bellInst, shaftInst, floralInst, bullInst, aoInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
  });

  // --- 3. Enclosing Perimeter Mudbrick + Limestone Dado + Blind-Window Niches + 8 Monumental Portals ---
  const buildWallWithTwoDoorways = (
    length: number,
    wallHeight: number,
    thickness: number,
    doorCentersLocal: readonly number[],
    doorWidth: number,
    doorHeight: number,
  ): THREE.Group => {
    const wallGroup = new THREE.Group();
    const halfLen = length * 0.5;
    const sortedDoors = [...doorCentersLocal].sort((a, b) => a - b);

    const segments: Array<[number, number]> = [
      [-halfLen, sortedDoors[0] - doorWidth * 0.5],
      [sortedDoors[0] + doorWidth * 0.5, sortedDoors[1] - doorWidth * 0.5],
      [sortedDoors[1] + doorWidth * 0.5, halfLen],
    ];

    segments.forEach(([startX, endX]) => {
      const segW = Math.max(0.5, endX - startX);
      const midX = (startX + endX) * 0.5;
      const segGeo = new THREE.BoxGeometry(segW, wallHeight, thickness);
      geometries.push(segGeo);
      const segMesh = new THREE.Mesh(segGeo, materials.mudbrickWall);
      segMesh.position.set(midX, wallHeight * 0.5, 0);
      segMesh.castShadow = enableShadows;
      segMesh.receiveShadow = enableShadows;
      wallGroup.add(segMesh);

      // Dressed limestone orthostat dado course along bottom of interior & exterior walls
      const dadoGeo = new THREE.BoxGeometry(segW, 1.42, thickness + 0.18);
      geometries.push(dadoGeo);
      const dadoMesh = new THREE.Mesh(dadoGeo, materials.limestone);
      dadoMesh.position.set(midX, 0.71, 0);
      dadoMesh.receiveShadow = enableShadows;
      wallGroup.add(dadoMesh);

      // Upper limestone cornice coping trim
      const copingGeo = new THREE.BoxGeometry(segW, 0.44, thickness + 0.24);
      geometries.push(copingGeo);
      const copingMesh = new THREE.Mesh(copingGeo, materials.limestone);
      copingMesh.position.set(midX, wallHeight - 0.22, 0);
      wallGroup.add(copingMesh);

      // Rhythmic Persepolis stone-framed blind-window architectural niches along wide wall bays
      if (segW > 8.5) {
        const nicheCount = Math.max(1, Math.floor((segW - 3.0) / 6.25));
        const nicheStep = segW / (nicheCount + 1);
        const frameOuterGeo = new THREE.BoxGeometry(2.45, 4.10, thickness + 0.24);
        const nicheInnerGeo = new THREE.BoxGeometry(1.75, 3.35, thickness + 0.10);
        const nicheLintelGeo = new THREE.BoxGeometry(2.85, 0.42, thickness + 0.44);
        geometries.push(frameOuterGeo, nicheInnerGeo, nicheLintelGeo);

        for (let n = 1; n <= nicheCount; n++) {
          const nx = startX + n * nicheStep;
          const frame = new THREE.Mesh(frameOuterGeo, materials.darkBasalt);
          frame.position.set(nx, 3.85, 0);
          frame.castShadow = enableShadows;
          frame.receiveShadow = enableShadows;
          wallGroup.add(frame);

          const recess = new THREE.Mesh(nicheInnerGeo, materials.mudbrickWall);
          recess.position.set(nx, 3.85, 0);
          recess.receiveShadow = enableShadows;
          wallGroup.add(recess);

          const nLintel = new THREE.Mesh(nicheLintelGeo, materials.carvedCapital);
          nLintel.position.set(nx, 6.08, 0);
          nLintel.castShadow = enableShadows;
          wallGroup.add(nLintel);
        }
      }
    });

    // Monumental Carved Basalt Doorways with Stepped Jambs, Rosette Reliefs & Curved Cavetto Cornice
    const headerH = wallHeight - doorHeight;
    sortedDoors.forEach((dx) => {
      // Mudbrick wall header above portal
      const headGeo = new THREE.BoxGeometry(doorWidth, headerH, thickness);
      geometries.push(headGeo);
      const headMesh = new THREE.Mesh(headGeo, materials.mudbrickWall);
      headMesh.position.set(dx, doorHeight + headerH * 0.5, 0);
      headMesh.castShadow = enableShadows;
      headMesh.receiveShadow = enableShadows;
      wallGroup.add(headMesh);

      // Stepped carved basalt door jamb piers + rosette-relief jamb faces
      const jambCoreGeo = new THREE.BoxGeometry(0.96, doorHeight, thickness + 0.36);
      const jambStepGeo = new THREE.BoxGeometry(0.42, doorHeight, thickness + 0.56);
      const reliefFaceGeo = new THREE.BoxGeometry(0.98, doorHeight - 0.16, 0.12);
      geometries.push(jambCoreGeo, jambStepGeo, reliefFaceGeo);

      [-1, 1].forEach((side) => {
        const jx = dx + side * (doorWidth * 0.5 + 0.48);
        const jamb = new THREE.Mesh(jambCoreGeo, materials.darkBasalt);
        jamb.position.set(jx, doorHeight * 0.5, 0);
        jamb.castShadow = enableShadows;
        jamb.receiveShadow = enableShadows;
        wallGroup.add(jamb);

        const jambStep = new THREE.Mesh(jambStepGeo, materials.darkBasalt);
        jambStep.position.set(dx + side * (doorWidth * 0.5 + 0.21), doorHeight * 0.5, 0);
        jambStep.castShadow = enableShadows;
        jambStep.receiveShadow = enableShadows;
        wallGroup.add(jambStep);

        // Carved 12-petal rosette relief border facing both sides of doorway
        [-1, 1].forEach((faceZ) => {
          const relief = new THREE.Mesh(reliefFaceGeo, materials.carvedReliefJamb);
          relief.position.set(jx, doorHeight * 0.5, faceZ * (thickness * 0.5 + 0.16));
          relief.receiveShadow = enableShadows;
          wallGroup.add(relief);
        });
      });

      // Heavy carved stone lintel + true extruded concave Egyptian-Achaemenid cavetto cornice both faces
      const lintelGeo = new THREE.BoxGeometry(doorWidth + 2.1, 0.88, thickness + 0.50);
      const cavettoFrontGeo = createCavettoCorniceGeometry(doorWidth + 2.45, thickness + 0.52);
      const cavettoBackGeo = createCavettoCorniceGeometry(doorWidth + 2.45, thickness + 0.52);
      cavettoBackGeo.rotateY(Math.PI);
      geometries.push(lintelGeo, cavettoFrontGeo, cavettoBackGeo);

      const lintel = new THREE.Mesh(lintelGeo, materials.darkBasalt);
      lintel.position.set(dx, doorHeight + 0.44, 0);
      lintel.castShadow = enableShadows;
      lintel.receiveShadow = enableShadows;
      wallGroup.add(lintel);

      const cavettoFront = new THREE.Mesh(cavettoFrontGeo, materials.cavettoCornice);
      cavettoFront.position.set(dx, doorHeight + 0.88, 0);
      cavettoFront.castShadow = enableShadows;
      wallGroup.add(cavettoFront);

      const cavettoBack = new THREE.Mesh(cavettoBackGeo, materials.cavettoCornice);
      cavettoBack.position.set(dx, doorHeight + 0.88, 0);
      cavettoBack.castShadow = enableShadows;
      wallGroup.add(cavettoBack);
    });

    return wallGroup;
  };

  // North Wall (Z = -12.0)
  const northWall = buildWallWithTwoDoorways(
    HALL_CONSTANTS.HALL_SIZE + HALL_CONSTANTS.WALL_THICKNESS * 2,
    HALL_CONSTANTS.WALL_HEIGHT,
    HALL_CONSTANTS.WALL_THICKNESS,
    HALL_CONSTANTS.DOORWAY_CENTERS_X,
    HALL_CONSTANTS.DOORWAY_WIDTH,
    HALL_CONSTANTS.DOORWAY_HEIGHT,
  );
  northWall.position.set(0, 0, HALL_CONSTANTS.NORTH_WALL_Z);
  group.add(northWall);

  // South Wall (Z = -80.5)
  const southWall = buildWallWithTwoDoorways(
    HALL_CONSTANTS.HALL_SIZE + HALL_CONSTANTS.WALL_THICKNESS * 2,
    HALL_CONSTANTS.WALL_HEIGHT,
    HALL_CONSTANTS.WALL_THICKNESS,
    HALL_CONSTANTS.DOORWAY_CENTERS_X,
    HALL_CONSTANTS.DOORWAY_WIDTH,
    HALL_CONSTANTS.DOORWAY_HEIGHT,
  );
  southWall.position.set(0, 0, HALL_CONSTANTS.SOUTH_WALL_Z);
  group.add(southWall);

  // West & East Walls (X = -/+ 34.25)
  const sideWallDoorLocalZ = HALL_CONSTANTS.SIDE_DOORWAY_CENTERS_Z.map((z) => z + 46.25);
  [-1, 1].forEach((side) => {
    const sideWall = buildWallWithTwoDoorways(
      HALL_CONSTANTS.HALL_SIZE,
      HALL_CONSTANTS.WALL_HEIGHT,
      HALL_CONSTANTS.WALL_THICKNESS,
      sideWallDoorLocalZ,
      HALL_CONSTANTS.DOORWAY_WIDTH,
      HALL_CONSTANTS.DOORWAY_HEIGHT,
    );
    sideWall.rotation.y = Math.PI * 0.5;
    sideWall.position.set(side * HALL_CONSTANTS.HALF_HALL, 0, -46.25);
    group.add(sideWall);
  });

  // --- 4. Northern Portico Anta Wing Walls & Flanking Guardian Bull Colossi ---
  const antaWallGeo = new THREE.BoxGeometry(2.6, HALL_CONSTANTS.WALL_HEIGHT - 0.5, 11.6);
  const antaDadoGeo = new THREE.BoxGeometry(2.78, 1.42, 11.75);
  const antaPilasterGeo = new THREE.BoxGeometry(2.85, HALL_CONSTANTS.WALL_HEIGHT - 0.4, 1.1);
  geometries.push(antaWallGeo, antaDadoGeo, antaPilasterGeo);

  [-1, 1].forEach((side) => {
    const ax = side * HALL_CONSTANTS.PORTICO_ANTAE_X;
    const anta = new THREE.Mesh(antaWallGeo, materials.mudbrickWall);
    anta.position.set(ax, (HALL_CONSTANTS.WALL_HEIGHT - 0.5) * 0.5, -5.0);
    anta.castShadow = enableShadows;
    anta.receiveShadow = enableShadows;
    group.add(anta);

    const antaDado = new THREE.Mesh(antaDadoGeo, materials.limestone);
    antaDado.position.set(ax, 0.71, -5.0);
    antaDado.receiveShadow = enableShadows;
    group.add(antaDado);

    // Dressed stone anta-end pilaster facing north courtyard
    const antaPilaster = new THREE.Mesh(antaPilasterGeo, materials.darkBasalt);
    antaPilaster.position.set(ax, (HALL_CONSTANTS.WALL_HEIGHT - 0.4) * 0.5, 0.6);
    antaPilaster.castShadow = enableShadows;
    antaPilaster.receiveShadow = enableShadows;
    group.add(antaPilaster);

    // Sculpted Monolithic Guardian Bull Colossus flanking the Northern Portico bays
    const guardianBull = new THREE.Mesh(
      columnAnatomy.guardianBullColossus,
      materials.darkBasalt,
    );
    guardianBull.position.set(side * 12.5, 0, 0.6);
    guardianBull.castShadow = enableShadows;
    guardianBull.receiveShadow = enableShadows;
    group.add(guardianBull);
  });

  // --- 5. Structurally Plausible 3-Tier Cedar Timber Roof & Portico Dentil Entablature ---
  // Documented uncertainty note: Exact Persepolis timber roof joinery did not survive fire;
  // modeled as primary longitudinal cedar girders seated inside every double-bull saddle with
  // carved bolster brackets, transverse secondary rafters, and coffered timber ceiling panels.
  const primarySpanLen = HALL_CONSTANTS.HALL_SIZE - 0.4;
  const primaryBeamGeo = new THREE.BoxGeometry(0.70, 0.72, primarySpanLen);
  const bolsterGeo = new THREE.BoxGeometry(0.86, 0.28, 2.35);
  const secondaryRafterGeo = new THREE.BoxGeometry(HALL_CONSTANTS.HALL_SIZE - 0.4, 0.48, 0.46);
  const cofferFrameXGeo = new THREE.BoxGeometry(HALL_CONSTANTS.HALL_SIZE - 0.4, 0.24, 0.26);
  geometries.push(primaryBeamGeo, bolsterGeo, secondaryRafterGeo, cofferFrameXGeo);

  // 10 Primary Cedar Architraves seated directly in all 100 bull saddles
  const primaryBeamInst = new THREE.InstancedMesh(primaryBeamGeo, materials.cedarTimber, 10);
  for (let c = 0; c < 10; c++) {
    const x = HALL_CONSTANTS.GRID_START_X + c * HALL_CONSTANTS.COLUMN_SPACING;
    dummy.position.set(x, HALL_CONSTANTS.PRIMARY_BEAM_Y, -46.25);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    primaryBeamInst.setMatrixAt(c, dummy.matrix);
  }
  primaryBeamInst.castShadow = enableShadows;
  primaryBeamInst.receiveShadow = enableShadows;
  primaryBeamInst.frustumCulled = false;
  group.add(primaryBeamInst);

  // 100 Carved Timber Bolster Brackets bridging each bull saddle & primary beam
  const bolsterInst = new THREE.InstancedMesh(bolsterGeo, materials.cedarTimber, 100);
  interiorCoords.forEach((col, i) => {
    dummy.position.set(col.x, HALL_CONSTANTS.COL_SADDLE_Y + 0.08, col.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bolsterInst.setMatrixAt(i, dummy.matrix);
  });
  bolsterInst.castShadow = enableShadows;
  bolsterInst.receiveShadow = enableShadows;
  bolsterInst.frustumCulled = false;
  group.add(bolsterInst);

  // 19 Transverse Secondary Rafters along column rows + intermediate bays
  const rafterCount = 19;
  const rafterInst = new THREE.InstancedMesh(secondaryRafterGeo, materials.cedarTimber, rafterCount);
  for (let i = 0; i < rafterCount; i++) {
    const z = HALL_CONSTANTS.GRID_FIRST_ROW_Z - i * (HALL_CONSTANTS.COLUMN_SPACING * 0.5);
    dummy.position.set(0, HALL_CONSTANTS.SECONDARY_RAFTER_Y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rafterInst.setMatrixAt(i, dummy.matrix);
  }
  rafterInst.castShadow = enableShadows;
  rafterInst.receiveShadow = enableShadows;
  rafterInst.frustumCulled = false;
  group.add(rafterInst);

  // Tertiary ceiling coffer battens creating rich overhead shadow relief
  const purlinCount = 38;
  const purlinInst = new THREE.InstancedMesh(cofferFrameXGeo, materials.cedarTimber, purlinCount);
  for (let i = 0; i < purlinCount; i++) {
    const z = HALL_CONSTANTS.NORTH_WALL_Z - 2.0 - i * 1.72;
    dummy.position.set(0, HALL_CONSTANTS.ROOF_DECK_Y - 0.22, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    purlinInst.setMatrixAt(i, dummy.matrix);
  }
  purlinInst.receiveShadow = enableShadows;
  purlinInst.frustumCulled = false;
  group.add(purlinInst);

  const deckGeo = new THREE.BoxGeometry(HALL_CONSTANTS.HALL_SIZE + 2.0, 0.34, HALL_CONSTANTS.HALL_SIZE + 2.0);
  geometries.push(deckGeo);
  const ceilingDeck = new THREE.Mesh(deckGeo, materials.cedarTimber);
  ceilingDeck.position.set(0, HALL_CONSTANTS.ROOF_DECK_Y, -46.25);
  ceilingDeck.receiveShadow = enableShadows;
  group.add(ceilingDeck);

  // Northern Portico Timber Ceiling + Stepped Achaemenid Dentil Frieze Entablature
  const porticoArchGeo = new THREE.BoxGeometry(57.8, 0.72, 0.72);
  const porticoRoofGeo = new THREE.BoxGeometry(58.8, 0.48, 13.8);
  const facadeFriezeGeo = createCavettoCorniceGeometry(59.4, 0.72);
  const dentilBlockGeo = new THREE.BoxGeometry(0.42, 0.38, 0.56);
  geometries.push(porticoArchGeo, porticoRoofGeo, facadeFriezeGeo, dentilBlockGeo);

  HALL_CONSTANTS.PORTICO_ROW_Z.forEach((pz) => {
    const pBeam = new THREE.Mesh(porticoArchGeo, materials.cedarTimber);
    pBeam.position.set(0, HALL_CONSTANTS.PRIMARY_BEAM_Y, pz);
    pBeam.castShadow = enableShadows;
    group.add(pBeam);
  });

  const porticoDeck = new THREE.Mesh(porticoRoofGeo, materials.cedarTimber);
  porticoDeck.position.set(0, HALL_CONSTANTS.ROOF_DECK_Y - 0.12, -5.2);
  porticoDeck.castShadow = enableShadows;
  porticoDeck.receiveShadow = enableShadows;
  group.add(porticoDeck);

  const facadeFrieze = new THREE.Mesh(facadeFriezeGeo, materials.cavettoCornice);
  facadeFrieze.position.set(0, HALL_CONSTANTS.ROOF_DECK_Y - 0.12, 1.50);
  facadeFrieze.castShadow = enableShadows;
  group.add(facadeFrieze);

  // 64 projecting Achaemenid dentil beam-ends along the Northern Portico fascia
  const dentilCount = 64;
  const dentilInst = new THREE.InstancedMesh(dentilBlockGeo, materials.carvedCapital, dentilCount);
  for (let i = 0; i < dentilCount; i++) {
    const dx = -28.35 + i * 0.90;
    dummy.position.set(dx, HALL_CONSTANTS.ROOF_DECK_Y - 0.36, 1.62);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dentilInst.setMatrixAt(i, dummy.matrix);
  }
  dentilInst.castShadow = enableShadows;
  dentilInst.frustumCulled = false;
  group.add(dentilInst);

  const occluders: THREE.Object3D[] = [shaftInst, bellInst, plinthInst, northWall, southWall];

  scene.add(group);

  return {
    group,
    materials,
    columnAnatomy,
    occluders,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      columnAnatomy.dispose();
      materials.dispose();
    },
  };
}
