import * as THREE from 'three';
import { getWoodById, getHardwareFinishById, getLayoutMetrics } from '../model/furnitureSchema';
import { getWoodTextures, getCarvedPanelTextures } from './proceduralTextures';

const CM = 0.01; // 1 cm = 0.01 Three.js world units

/**
 * Adds crisp architectural linework to a mesh when rendering in 3D Technical Blueprint mode.
 */
function attachTechnicalEdges(mesh, thresholdAngle = 22) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const lineMat = new THREE.LineBasicMaterial({ color: 0x1c1814 });
  const line = new THREE.LineSegments(edges, lineMat);
  line.userData.isEdgeOverlay = true;
  mesh.add(line);
}

/**
 * Helper to create a mesh with standard shadow/selection metadata and optional technical edges.
 */
function createPartMesh(geometry, material, meta, isTechnical, edgeThreshold = 22) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = !isTechnical;
  mesh.receiveShadow = !isTechnical;
  mesh.userData = { ...meta };
  if (isTechnical) {
    attachTechnicalEdges(mesh, edgeThreshold);
  }
  return mesh;
}

/**
 * Builds a single sculpted leg geometry in local space where y=0 is floor and y=height is top attachment.
 */
function createLegGeometry(style, heightM, thicknessM, fluted) {
  const r = thicknessM / 2;

  if (style === 'cabriole') {
    // Authentic S-curved Louis XV Cabriole profile using a Lathe with slight sculpted wave
    // plus organic knee bulge & graceful slender ankle + pad foot
    const pts = [];
    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps; // 0 = floor, 1 = top under carcass
      let rad = r;
      if (t < 0.08) {
        // Pad foot
        rad = r * (0.58 + Math.sin((t / 0.08) * Math.PI) * 0.22);
      } else if (t < 0.35) {
        // Slender curved ankle
        const k = (t - 0.08) / 0.27;
        rad = r * (0.48 + k * 0.14);
      } else if (t < 0.78) {
        // Sculpted cabriole knee swell
        const k = (t - 0.35) / 0.43;
        rad = r * (0.62 + Math.sin(k * Math.PI) * 0.52 + k * 0.22);
      } else {
        // Upper shoulder block
        const k = (t - 0.78) / 0.22;
        rad = r * (0.84 + k * 0.28);
      }
      pts.push(new THREE.Vector2(Math.max(0.004, rad), t * heightM));
    }
    const geo = new THREE.LatheGeometry(pts, 18);
    // Apply genuine S-curve displacement along X and Z so it has the iconic cabriole silhouette!
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = y / heightM;
      const sCurve = Math.sin(t * Math.PI * 1.75 - 0.25) * r * 0.72 * Math.sin(t * Math.PI);
      pos.setX(i, pos.getX(i) + sCurve);
      pos.setZ(i, pos.getZ(i) + sCurve);
    }
    geo.computeVertexNormals();
    return geo;
  }

  if (style === 'torneada') {
    // Classical turned baluster & vase wood lathe profile
    const profile = [
      [0.0, 0.42],
      [0.05, 0.62],
      [0.1, 0.56],
      [0.14, 0.4],
      [0.24, 0.46],
      [0.36, 0.88],
      [0.48, 0.96],
      [0.58, 0.76],
      [0.64, 0.48],
      [0.7, 0.74],
      [0.76, 0.54],
      [0.84, 0.88],
      [1.0, 0.96],
    ].map(([t, mult]) => new THREE.Vector2(Math.max(0.004, r * mult), t * heightM));
    return new THREE.LatheGeometry(profile, 22);
  }

  if (style === 'conica') {
    const geo = new THREE.CylinderGeometry(r * 0.92, r * 0.48, heightM, 18);
    geo.translate(0, heightM / 2, 0);
    return geo;
  }

  if (style === 'acanalada' || fluted) {
    // Tapered fluted Art Deco column
    const radialSegs = 24;
    const geo = new THREE.CylinderGeometry(r * 0.96, r * 0.56, heightM, radialSegs, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(z, x);
      const flute = 1 + Math.sin(angle * 12) * 0.085;
      pos.setX(i, x * flute);
      pos.setZ(i, z * flute);
    }
    geo.translate(0, heightM / 2, 0);
    geo.computeVertexNormals();
    return geo;
  }

  // Default: 'recta' (straight solid tapered-edge square leg)
  const geo = new THREE.BoxGeometry(thicknessM, heightM, thicknessM);
  geo.translate(0, heightM / 2, 0);
  return geo;
}

/**
 * Builds a decorative lower apron (faldón) along the front edge.
 */
function createApronGeometry(widthM, apronH, thicknessM, style) {
  if (style === 'ninguno') return null;

  const shape = new THREE.Shape();
  const hw = widthM / 2;

  shape.moveTo(-hw, apronH);
  shape.lineTo(hw, apronH);

  if (style === 'recto') {
    shape.lineTo(hw, 0);
    shape.lineTo(-hw, 0);
  } else if (style === 'arqueado') {
    shape.lineTo(hw, 0);
    shape.quadraticCurveTo(0, apronH * 0.58, -hw, 0);
  } else {
    // 'onda' (Louis XV graceful double-scroll apron wave)
    shape.lineTo(hw, 0);
    shape.bezierCurveTo(hw * 0.65, apronH * 0.08, hw * 0.45, apronH * 0.65, hw * 0.16, apronH * 0.42);
    shape.quadraticCurveTo(0, apronH * 0.06, -hw * 0.16, apronH * 0.42);
    shape.bezierCurveTo(-hw * 0.45, apronH * 0.65, -hw * 0.65, apronH * 0.08, -hw, 0);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thicknessM,
    bevelEnabled: false,
    curveSegments: 24,
  });
  geo.translate(0, 0, -thicknessM / 2);
  return geo;
}

/**
 * Creates 3D hardware pull / knob / handle centered at local (0,0,0) facing +Z.
 */
function createHardwareGroup(style, hwMat, meta, isTechnical) {
  const g = new THREE.Group();
  if (style === 'ninguno') return g;

  if (style === 'perilla') {
    const stem = createPartMesh(
      new THREE.CylinderGeometry(0.005, 0.007, 0.016, 12).rotateX(Math.PI / 2),
      hwMat,
      meta,
      isTechnical
    );
    stem.position.z = 0.008;
    const knob = createPartMesh(new THREE.SphereGeometry(0.014, 16, 12), hwMat, meta, isTechnical);
    knob.scale.set(1, 1, 0.76);
    knob.position.z = 0.022;
    g.add(stem, knob);
  } else if (style === 'asa') {
    // Backplate + curved classical bail pull
    const plate = createPartMesh(new THREE.BoxGeometry(0.095, 0.028, 0.004), hwMat, meta, isTechnical);
    plate.position.z = 0.002;
    const leftPost = createPartMesh(
      new THREE.CylinderGeometry(0.004, 0.005, 0.014, 10).rotateX(Math.PI / 2),
      hwMat,
      meta,
      isTechnical
    );
    leftPost.position.set(-0.032, 0, 0.009);
    const rightPost = leftPost.clone();
    rightPost.position.x = 0.032;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.032, 0, 0.015),
      new THREE.Vector3(-0.028, -0.016, 0.024),
      new THREE.Vector3(0, -0.022, 0.027),
      new THREE.Vector3(0.028, -0.016, 0.024),
      new THREE.Vector3(0.032, 0, 0.015),
    ]);
    const bail = createPartMesh(new THREE.TubeGeometry(curve, 16, 0.0036, 8, false), hwMat, meta, isTechnical);
    g.add(plate, leftPost, rightPost, bail);
  } else if (style === 'manija') {
    const bar = createPartMesh(new THREE.BoxGeometry(0.11, 0.008, 0.008), hwMat, meta, isTechnical);
    bar.position.z = 0.024;
    const postL = createPartMesh(new THREE.BoxGeometry(0.008, 0.008, 0.024), hwMat, meta, isTechnical);
    postL.position.set(-0.042, 0, 0.012);
    const postR = postL.clone();
    postR.position.x = 0.042;
    g.add(bar, postL, postR);
  } else if (style === 'aro') {
    const rosette = createPartMesh(
      new THREE.CylinderGeometry(0.014, 0.015, 0.004, 16).rotateX(Math.PI / 2),
      hwMat,
      meta,
      isTechnical
    );
    rosette.position.z = 0.002;
    const ring = createPartMesh(new THREE.TorusGeometry(0.018, 0.0034, 10, 22), hwMat, meta, isTechnical);
    ring.position.set(0, -0.016, 0.012);
    ring.rotation.x = 0.18;
    g.add(rosette, ring);
  }

  return g;
}

/**
 * Main Parametric Furniture 3D Builder.
 * Returns a THREE.Group positioned with floor at y = 0 and centered on X/Z.
 */
export function buildFurniture3D(config, options = {}) {
  const {
    mode = 'realistic',
    selectedPart = null,
    openAmount = 0,
    explodeAmount = 0,
  } = options;

  const isTechnical = mode === 'technical';
  const root = new THREE.Group();
  root.name = 'FurnitureRoot';

  const W = config.width * CM;
  const BH = config.bodyHeight * CM;
  const D = config.depth * CM;
  const T = config.thickness * CM;
  const legCount = config.legs.count;
  const legH = (legCount === 0 ? 8 : config.legs.height) * CM;
  const overhang = config.topOverhang * CM;
  const explodeM = explodeAmount * 0.18; // max 18 cm separation

  // Determine roughness adjustment from finish sheen
  const sheenOffset = config.finishSheen === 'mate' ? 0.18 : config.finishSheen === 'brillante' ? -0.18 : 0;

  const createWoodMaterial = (woodId, carvingObj, isSelected = false, horizontal = true) => {
    if (isTechnical) {
      return new THREE.MeshStandardMaterial({
        color: isSelected ? 0xe7d6bc : 0xfaf8f3,
        roughness: 0.95,
        metalness: 0,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      });
    }

    const wood = getWoodById(woodId);
    const useCarving = carvingObj && carvingObj.pattern && carvingObj.pattern !== 'none';
    const tex = useCarving
      ? getCarvedPanelTextures(woodId, carvingObj)
      : getWoodTextures(woodId, horizontal);

    const roughness = Math.min(0.92, Math.max(0.14, wood.roughness + sheenOffset));
    return new THREE.MeshStandardMaterial({
      map: tex.map,
      bumpMap: tex.bumpMap,
      bumpScale: useCarving ? 0.016 * (carvingObj.depth ?? 0.75) : 0.0025,
      roughness,
      metalness: 0.03,
      emissive: isSelected ? new THREE.Color(0x9e7438) : new THREE.Color(0x000000),
      emissiveIntensity: isSelected ? 0.24 : 0,
    });
  };

  const hwSpec = getHardwareFinishById(config.hardwareFinish);
  const hwMat = isTechnical
    ? new THREE.MeshStandardMaterial({ color: 0xe6e1d8, roughness: 0.9 })
    : new THREE.MeshStandardMaterial({
        color: hwSpec.color,
        metalness: hwSpec.metalness,
        roughness: hwSpec.roughness,
      });

  const glassMat = isTechnical
    ? new THREE.MeshStandardMaterial({
        color: 0xdbe7ee,
        transparent: true,
        opacity: 0.35,
        roughness: 0.5,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xdce8e6,
        transparent: true,
        opacity: 0.28,
        roughness: 0.08,
        metalness: 0.05,
        reflectivity: 0.9,
      });

  const isPartSelected = (type, id = null) => {
    if (!selectedPart) return false;
    if (selectedPart.type !== type) return false;
    if (id !== null && selectedPart.id && selectedPart.id !== id) return false;
    return true;
  };

  const bodyMat = createWoodMaterial(config.wood, null, isPartSelected('body'));
  const sideCarvedMat = config.carving.applySides
    ? createWoodMaterial(config.wood, config.carving, isPartSelected('body'))
    : bodyMat;
  const topWoodId = config.topWood === 'same' ? config.wood : config.topWood;
  const topMat = createWoodMaterial(topWoodId, null, isPartSelected('top'));
  const interiorMat = isTechnical
    ? new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.95 })
    : createWoodMaterial(config.wood, null, false, true);

  // =========================================================================
  // 1. CARCASS (Cuerpo: laterales, piso, techo interno, fondo, divisores)
  // =========================================================================
  const carcassGroup = new THREE.Group();
  carcassGroup.position.y = legH;

  // Bottom board
  const bottomBoard = createPartMesh(
    new THREE.BoxGeometry(W, T, D),
    bodyMat,
    { partType: 'body', label: 'Cuerpo / Estructura' },
    isTechnical
  );
  bottomBoard.position.y = T / 2;
  carcassGroup.add(bottomBoard);

  // Left & Right side panels
  const sideH = BH - T;
  const leftSide = createPartMesh(
    new THREE.BoxGeometry(T, sideH, D),
    sideCarvedMat,
    { partType: 'body', label: 'Lateral izquierdo' },
    isTechnical
  );
  leftSide.position.set(-W / 2 + T / 2 - explodeM * 0.45, T + sideH / 2, 0);
  carcassGroup.add(leftSide);

  const rightSide = createPartMesh(
    new THREE.BoxGeometry(T, sideH, D),
    sideCarvedMat,
    { partType: 'body', label: 'Lateral derecho' },
    isTechnical
  );
  rightSide.position.set(W / 2 - T / 2 + explodeM * 0.45, T + sideH / 2, 0);
  carcassGroup.add(rightSide);

  // Back panel
  const backT = Math.min(T * 0.6, 0.012);
  const backPanel = createPartMesh(
    new THREE.BoxGeometry(W - T * 1.2, sideH, backT),
    interiorMat,
    { partType: 'body', label: 'Fondo trasero' },
    isTechnical
  );
  backPanel.position.set(0, T + sideH / 2, -D / 2 + backT / 2 - explodeM * 0.5);
  carcassGroup.add(backPanel);

  // Internal vertical bay dividers & horizontal rails (asymmetric-aware)
  const layoutM = getLayoutMetrics(config);
  const innerW = layoutM.innerW * CM;
  const innerH = layoutM.innerH * CM;
  const dividerT = layoutM.dividerT * CM;

  layoutM.dividerXs.forEach((dxCm) => {
    const divMesh = createPartMesh(
      new THREE.BoxGeometry(dividerT, innerH, D - T * 1.4),
      interiorMat,
      { partType: 'body', label: 'Divisor interno' },
      isTechnical
    );
    divMesh.position.set(dxCm * CM, T + innerH / 2, -T * 0.25);
    carcassGroup.add(divMesh);
  });

  layoutM.railYs.forEach((ryCm) => {
    const rail = createPartMesh(
      new THREE.BoxGeometry(innerW, T * 0.65, D - T * 1.4),
      interiorMat,
      { partType: 'body', label: 'Travesaño horizontal' },
      isTechnical
    );
    rail.position.set(0, ryCm * CM, -T * 0.25);
    carcassGroup.add(rail);
  });

  // Decorative Front Apron (Faldón)
  if (config.apronStyle !== 'ninguno' && legCount > 0) {
    const apronH = Math.min(legH * 0.38, 0.075);
    const apronGeo = createApronGeometry(W - T * 0.5, apronH, T * 0.72, config.apronStyle);
    if (apronGeo) {
      const apronMat = config.carving.applyApron
        ? createWoodMaterial(config.wood, config.carving, isPartSelected('body'))
        : bodyMat;
      const apronMesh = createPartMesh(
        apronGeo,
        apronMat,
        { partType: 'body', label: 'Faldón decorativo' },
        isTechnical
      );
      apronMesh.position.set(0, -apronH + 0.002, D / 2 - T * 0.45 + explodeM * 0.35);
      carcassGroup.add(apronMesh);
    }
  }

  root.add(carcassGroup);

  // =========================================================================
  // 2. TOP SURFACE (Tapa superior con perfiles)
  // =========================================================================
  const topGroup = new THREE.Group();
  topGroup.position.y = legH + BH + explodeM * 0.9;
  const topW = W + overhang * 2;
  const topD = D + overhang * 1.4;
  const topZShift = overhang * 0.35;

  if (config.topProfile === 'recta') {
    const topMesh = createPartMesh(
      new THREE.BoxGeometry(topW, T, topD),
      topMat,
      { partType: 'top', label: 'Tapa superior' },
      isTechnical
    );
    topMesh.position.set(0, T / 2, topZShift);
    topGroup.add(topMesh);
  } else if (config.topProfile === 'biselada') {
    const lower = createPartMesh(
      new THREE.BoxGeometry(topW - 0.012, T * 0.45, topD - 0.012),
      topMat,
      { partType: 'top', label: 'Tapa biselada' },
      isTechnical
    );
    lower.position.set(0, T * 0.225, topZShift);
    const upper = createPartMesh(
      new THREE.BoxGeometry(topW, T * 0.65, topD),
      topMat,
      { partType: 'top', label: 'Tapa biselada' },
      isTechnical
    );
    upper.position.set(0, T * 0.75, topZShift);
    topGroup.add(lower, upper);
  } else if (config.topProfile === 'doble') {
    const tier1 = createPartMesh(
      new THREE.BoxGeometry(W + overhang * 0.9, T * 0.55, D + overhang * 0.6),
      topMat,
      { partType: 'top', label: 'Cornisa superior' },
      isTechnical
    );
    tier1.position.set(0, T * 0.275, topZShift * 0.5);
    const tier2 = createPartMesh(
      new THREE.BoxGeometry(topW - 0.008, T * 0.55, topD - 0.008),
      topMat,
      { partType: 'top', label: 'Cornisa superior' },
      isTechnical
    );
    tier2.position.set(0, T * 0.82, topZShift * 0.85);
    const tier3 = createPartMesh(
      new THREE.BoxGeometry(topW + 0.012, T * 0.5, topD + 0.012),
      topMat,
      { partType: 'top', label: 'Cornisa superior' },
      isTechnical
    );
    tier3.position.set(0, T * 1.32, topZShift);
    topGroup.add(tier1, tier2, tier3);
  } else {
    // 'moldura' (classical stepped molded edge)
    const sub = createPartMesh(
      new THREE.BoxGeometry(topW - 0.014, T * 0.5, topD - 0.014),
      topMat,
      { partType: 'top', label: 'Tapa moldurada' },
      isTechnical
    );
    sub.position.set(0, T * 0.25, topZShift * 0.75);
    const crown = createPartMesh(
      new THREE.BoxGeometry(topW, T * 0.72, topD),
      topMat,
      { partType: 'top', label: 'Tapa moldurada' },
      isTechnical
    );
    crown.position.set(0, T * 0.84, topZShift);
    topGroup.add(sub, crown);
  }

  root.add(topGroup);

  // =========================================================================
  // 3. MODULES (Cajones, Puertas, Puertas Vidriadas, Estantes Internos)
  // =========================================================================
  const modulesGroup = new THREE.Group();
  modulesGroup.position.y = legH;

  const hwTech = config.hardwareTech || { doorOverlay: 'overlay', drawerSlideType: 'telescopica', revealMm: 3 };
  const frontGap = ((hwTech.revealMm ?? 3) / 10) * CM;
  const frontT = Math.min(T * 0.85, 0.022);
  const isInset = hwTech.doorOverlay === 'inset';
  const isHalfOverlay = hwTech.doorOverlay === 'half_overlay';
  const overlayExpandW = isInset ? -frontGap * 2 : isHalfOverlay ? T * 0.34 - frontGap : T * 0.72 - frontGap;
  const overlayExpandH = isInset ? -frontGap * 2 : isHalfOverlay ? T * 0.18 - frontGap : T * 0.38 - frontGap;
  const frontPlaneZ = isInset ? D / 2 - frontT / 2 - 0.001 : D / 2 + frontT / 2;
  const hingePlaneZ = isInset ? D / 2 - frontT : D / 2;
  const slideClearM =
    (hwTech.drawerSlideType === 'madera' ? 0.2 : hwTech.drawerSlideType === 'oculta' ? 1.05 : 1.27) * CM;

  (config.layout.modules || []).forEach((mod) => {
    const modSelected = isPartSelected('module', mod.id);
    const bayW = (layoutM.colWidths[mod.col] ?? layoutM.colWidths[0]) * CM;
    const rowH = (layoutM.rowHeights[mod.row] ?? layoutM.rowHeights[0]) * CM;
    const bayCenterX = (layoutM.colCenters[mod.col] ?? 0) * CM;
    const cellTopY = (layoutM.rowTops[mod.row] ?? (T / CM + layoutM.innerH)) * CM;
    const cellCenterY = (layoutM.rowCenters[mod.row] ?? (T / CM + layoutM.innerH / 2)) * CM;
    const modW = Math.max(0.06, bayW + overlayExpandW);
    const modH = Math.max(0.06, rowH + overlayExpandH);

    // Effective carving for this module (global or override)
    const effectiveCarving =
      mod.carvingOverride && mod.carvingOverride !== 'inherit'
        ? { ...config.carving, pattern: mod.carvingOverride }
        : config.carving.applyFronts
          ? config.carving
          : { ...config.carving, pattern: 'none' };

    const frontFrameMat = createWoodMaterial(config.wood, null, modSelected);
    const frontCarvedMat = createWoodMaterial(config.wood, effectiveCarving, modSelected);

    // Internal shelves (for doors, glass doors, and open bays)
    if (mod.type !== 'drawer' && mod.shelves > 0) {
      const shelfDepth = D - T * 2.1 - (isInset ? frontT + 0.005 : 0);
      const shelfThickness = Math.min(T * 0.75, 0.018);
      const tiltRad = ((mod.shelfTilt || 0) * Math.PI) / 180;
      for (let s = 1; s <= mod.shelves; s++) {
        const sy = cellTopY - (rowH * s) / (mod.shelves + 1);
        const shelfMesh = createPartMesh(
          new THREE.BoxGeometry(bayW - 0.004, shelfThickness, shelfDepth),
          interiorMat,
          { partType: 'module', partId: mod.id, label: `Estante (${mod.col + 1},${mod.row + 1})` },
          isTechnical
        );
        shelfMesh.position.set(bayCenterX, sy, -T * 0.35 - (isInset ? frontT * 0.45 : 0) + explodeM * 0.4);
        shelfMesh.rotation.x = tiltRad;
        modulesGroup.add(shelfMesh);
      }
    }

    if (mod.type === 'open') {
      // Open compartment with clickable subtle invisible/shelf hitbox via shelves or back
      return;
    }

    const meta = {
      partType: 'module',
      partId: mod.id,
      label: `${mod.type === 'drawer' ? 'Cajón' : mod.type.startsWith('glass') ? 'Puerta vidriada' : 'Puerta'} (Col ${mod.col + 1}, Fila ${mod.row + 1})`,
    };

    if (mod.type === 'drawer') {
      const drawerGroup = new THREE.Group();
      const slideOut = openAmount * (D * 0.52) + explodeM * 1.1;
      drawerGroup.position.set(bayCenterX, cellCenterY, frontPlaneZ + slideOut);

      // Framed drawer front: outer frame + inset carved panel
      const frameBorder = Math.min(0.022, modH * 0.14);
      const baseFront = createPartMesh(
        new THREE.BoxGeometry(modW, modH, frontT * 0.7),
        frontFrameMat,
        meta,
        isTechnical
      );
      drawerGroup.add(baseFront);

      const carvedPanel = createPartMesh(
        new THREE.BoxGeometry(
          Math.max(0.02, modW - frameBorder * 2),
          Math.max(0.02, modH - frameBorder * 2),
          frontT * 0.48
        ),
        frontCarvedMat,
        meta,
        isTechnical
      );
      carvedPanel.position.z = frontT * 0.32;
      drawerGroup.add(carvedPanel);

      // Real inner drawer box (visible when drawer opens or explodes)
      const boxD = D - T * 2.2 - (isInset ? frontT : 0);
      const boxH = rowH * 0.7;
      const boxW = Math.max(0.06, bayW - slideClearM * 2);
      const wallT = 0.012;

      const dBottom = createPartMesh(
        new THREE.BoxGeometry(boxW, wallT, boxD),
        interiorMat,
        meta,
        isTechnical
      );
      dBottom.position.set(0, -boxH / 2 + wallT / 2, -frontT / 2 - boxD / 2);

      const dLeft = createPartMesh(
        new THREE.BoxGeometry(wallT, boxH, boxD),
        interiorMat,
        meta,
        isTechnical
      );
      dLeft.position.set(-boxW / 2 + wallT / 2, 0, -frontT / 2 - boxD / 2);

      const dRight = dLeft.clone();
      dRight.position.x = boxW / 2 - wallT / 2;

      const dBack = createPartMesh(
        new THREE.BoxGeometry(boxW, boxH, wallT),
        interiorMat,
        meta,
        isTechnical
      );
      dBack.position.set(0, 0, -frontT / 2 - boxD + wallT / 2);

      drawerGroup.add(dBottom, dLeft, dRight, dBack);

      // Hardware centered on drawer (or twin pulls for very wide drawers)
      if (modW > 0.62) {
        const hwL = createHardwareGroup(config.hardwareStyle, hwMat, meta, isTechnical);
        hwL.position.set(-modW * 0.24, 0, frontT * 0.56);
        const hwR = createHardwareGroup(config.hardwareStyle, hwMat, meta, isTechnical);
        hwR.position.set(modW * 0.24, 0, frontT * 0.56);
        drawerGroup.add(hwL, hwR);
      } else {
        const hw = createHardwareGroup(config.hardwareStyle, hwMat, meta, isTechnical);
        hw.position.set(0, 0, frontT * 0.56);
        drawerGroup.add(hw);
      }

      modulesGroup.add(drawerGroup);
    } else {
      // Door (left or right hinged, solid carved or glass)
      const isLeftHinge = mod.type === 'door_left' || mod.type === 'glass_left';
      const isGlass = mod.type.startsWith('glass_');

      const pivot = new THREE.Group();
      const hingeX = bayCenterX + (isLeftHinge ? -modW / 2 : modW / 2);
      pivot.position.set(hingeX, cellCenterY, hingePlaneZ + explodeM * 1.1);
      const swingAngle = openAmount * (Math.PI * 0.56) * (isLeftHinge ? -1 : 1);
      pivot.rotation.y = swingAngle;

      const doorCenterOffset = isLeftHinge ? modW / 2 : -modW / 2;
      const doorLocal = new THREE.Group();
      doorLocal.position.set(doorCenterOffset, 0, frontT / 2);

      if (isGlass) {
        // Wooden frame stiles & rails around glass pane + subtle decorative muntin cross
        const stileW = Math.min(0.042, modW * 0.16);
        const railH = Math.min(0.042, modH * 0.12);

        const leftStile = createPartMesh(
          new THREE.BoxGeometry(stileW, modH, frontT),
          frontFrameMat,
          meta,
          isTechnical
        );
        leftStile.position.x = -modW / 2 + stileW / 2;

        const rightStile = leftStile.clone();
        rightStile.position.x = modW / 2 - stileW / 2;

        const topRail = createPartMesh(
          new THREE.BoxGeometry(modW - stileW * 2, railH, frontT),
          frontFrameMat,
          meta,
          isTechnical
        );
        topRail.position.y = modH / 2 - railH / 2;

        const botRail = topRail.clone();
        botRail.position.y = -modH / 2 + railH / 2;

        const glassW = Math.max(0.02, modW - stileW * 2 + 0.004);
        const glassH = Math.max(0.02, modH - railH * 2 + 0.004);
        const pane = createPartMesh(
          new THREE.BoxGeometry(glassW, glassH, 0.005),
          glassMat,
          meta,
          isTechnical
        );

        // Classical vertical + horizontal muntin bars
        const muntinV = createPartMesh(
          new THREE.BoxGeometry(0.012, glassH, frontT * 0.55),
          frontFrameMat,
          meta,
          isTechnical
        );
        const muntinH = createPartMesh(
          new THREE.BoxGeometry(glassW, 0.012, frontT * 0.55),
          frontFrameMat,
          meta,
          isTechnical
        );

        doorLocal.add(leftStile, rightStile, topRail, botRail, pane, muntinV, muntinH);
      } else {
        // Solid carved door: mitered outer frame + raised carved inner panel
        const border = Math.min(0.032, modW * 0.12, modH * 0.12);
        const backing = createPartMesh(
          new THREE.BoxGeometry(modW, modH, frontT * 0.72),
          frontFrameMat,
          meta,
          isTechnical
        );
        const panel = createPartMesh(
          new THREE.BoxGeometry(Math.max(0.02, modW - border * 2), Math.max(0.02, modH - border * 2), frontT * 0.45),
          frontCarvedMat,
          meta,
          isTechnical
        );
        panel.position.z = frontT * 0.34;
        doorLocal.add(backing, panel);
      }

      // Hardware on the opening edge of the door
      const hw = createHardwareGroup(config.hardwareStyle, hwMat, meta, isTechnical);
      const handleX = isLeftHinge ? modW / 2 - 0.032 : -modW / 2 + 0.032;
      hw.position.set(handleX, modH > 0.55 ? 0.04 : 0, frontT * 0.58);
      if (config.hardwareStyle === 'manija') {
        hw.rotation.z = Math.PI / 2; // Vertical modern bar pull on doors
      }
      doorLocal.add(hw);

      pivot.add(doorLocal);
      modulesGroup.add(pivot);
    }
  });

  root.add(modulesGroup);

  // =========================================================================
  // 4. LEGS OR PLINTH (Patas 4/6/8 con estilo, inclinación, rotación o Zócalo)
  // =========================================================================
  const legsGroup = new THREE.Group();
  legsGroup.position.y = -explodeM * 0.85;

  if (legCount === 0) {
    // Solid recessed plinth / zócalo
    const plinthInset = 0.022;
    const plinthMesh = createPartMesh(
      new THREE.BoxGeometry(W - plinthInset * 2, legH, D - plinthInset * 2),
      createWoodMaterial(config.wood, null, isPartSelected('legs')),
      { partType: 'legs', partId: 'plinth', label: 'Zócalo base' },
      isTechnical
    );
    plinthMesh.position.y = legH / 2;
    legsGroup.add(plinthMesh);
  } else {
    const insetX = Math.max(config.legs.thickness * CM * 0.75, 0.045);
    const insetZ = Math.max(config.legs.thickness * CM * 0.75, 0.045);
    const halfX = W / 2 - insetX;
    const halfZ = D / 2 - insetZ;

    // Determine X positions per row (front and back)
    let xCoords = [-halfX, halfX];
    if (legCount === 6) {
      xCoords = [-halfX, 0, halfX];
    } else if (legCount === 8) {
      xCoords = [-halfX, -halfX / 3, halfX / 3, halfX];
    }

    const zRows = [
      { z: halfZ, side: 'front', label: 'Frontal' },
      { z: -halfZ, side: 'back', label: 'Trasera' },
    ];

    let legIdx = 0;
    zRows.forEach((zr) => {
      xCoords.forEach((x, xi) => {
        legIdx += 1;
        const legId = `leg-${zr.side}-${xi}`;
        const ov = config.legs.overrides?.[legId] || {};

        const lStyle = ov.style ?? config.legs.style;
        const lHeightM = (ov.height ?? config.legs.height) * CM;
        const lThickM = (ov.thickness ?? config.legs.thickness) * CM;
        const lTiltDeg = ov.tilt ?? config.legs.tilt;
        const lRotDeg = ov.rotation ?? config.legs.rotation;

        const legSelected =
          isPartSelected('legs', legId) || (selectedPart?.type === 'legs' && !selectedPart?.id);
        const legMat = createWoodMaterial(config.wood, null, legSelected, false);

        const legGeo = createLegGeometry(lStyle, lHeightM, lThickM, config.legs.fluted);
        // Shift geometry so pivot is at the TOP where leg attaches to the carcass (y = 0 at attachment, foot at -lHeightM)
        legGeo.translate(0, -lHeightM, 0);

        const legHolder = new THREE.Group();
        legHolder.position.set(x, legH, zr.z);

        const legMesh = createPartMesh(
          legGeo,
          legMat,
          { partType: 'legs', partId: legId, label: `Pata ${legIdx} (${zr.label})` },
          isTechnical,
          28
        );

        // Optional brass ferrule cuff at the bottom of the leg
        if (config.legs.brassFoot) {
          const footH = Math.min(0.036, lHeightM * 0.2);
          const footR = (lThickM / 2) * (lStyle === 'recta' ? 0.72 : 0.56);
          const cuff = createPartMesh(
            new THREE.CylinderGeometry(footR * 1.06, footR * 0.92, footH, 16),
            hwMat,
            { partType: 'legs', partId: legId, label: `Regatón pata ${legIdx}` },
            isTechnical
          );
          cuff.position.y = -lHeightM + footH / 2;
          legMesh.add(cuff);
        }

        // Apply individual/global rotation around Y (orientation)
        // For cabriole legs, point the graceful S-curve diagonally outward toward the corner
        const autoCornerAngle =
          lStyle === 'cabriole'
            ? Math.atan2(zr.z >= 0 ? 1 : -1, x === 0 ? 0.001 : x > 0 ? 1 : -1) - Math.PI / 4
            : 0;
        legMesh.rotation.y = autoCornerAngle + (lRotDeg * Math.PI) / 180;

        // Apply outward inclination (splay tilt)
        const tiltRad = (lTiltDeg * Math.PI) / 180;
        const dirX = Math.abs(x) < 0.01 ? 0 : Math.sign(x);
        const dirZ = Math.sign(zr.z);
        // Positive rotation.z tilts bottom toward +X; negative tilts bottom toward -X
        legHolder.rotation.z = dirX * tiltRad;
        legHolder.rotation.x = -dirZ * tiltRad * 0.78;

        legHolder.add(legMesh);
        legsGroup.add(legHolder);
      });
    });
  }

  root.add(legsGroup);

  // =========================================================================
  // 5. GROUNDING CHECK (ensure lowest vertex sits cleanly at y = 0)
  // =========================================================================
  root.updateMatrixWorld(true);
  if (explodeAmount === 0) {
    const box = new THREE.Box3().setFromObject(root);
    if (isFinite(box.min.y)) {
      root.position.y -= box.min.y;
    }
  }

  return root;
}
