/**
 * Parametric Furniture Schema, Asymmetric Layout Engine, Wood/Hardware/Carving Catalogs & Presets
 * All dimensions are in centimeters (cm).
 */

export const WOOD_MATERIALS = [
  {
    id: 'nogal',
    name: 'Nogal Oscuro',
    baseColor: '#4e3424',
    grainColor: '#2d1c12',
    highlightColor: '#6d4c37',
    roughness: 0.42,
    knotIntensity: 0.35,
    defaultPricePerBdFt: 11500,
    defaultPricePerBoard: 125000,
  },
  {
    id: 'petiribi',
    name: 'Petiribí',
    baseColor: '#9b744b',
    grainColor: '#694a2a',
    highlightColor: '#bd966b',
    roughness: 0.46,
    knotIntensity: 0.4,
    defaultPricePerBdFt: 9800,
    defaultPricePerBoard: 112000,
  },
  {
    id: 'roble',
    name: 'Roble Claro',
    baseColor: '#c3a277',
    grainColor: '#97764f',
    highlightColor: '#dbc09c',
    roughness: 0.5,
    knotIntensity: 0.28,
    defaultPricePerBdFt: 10800,
    defaultPricePerBoard: 118000,
  },
  {
    id: 'cedro',
    name: 'Cedro Rojizo',
    baseColor: '#8d482f',
    grainColor: '#5c2a19',
    highlightColor: '#b06346',
    roughness: 0.44,
    knotIntensity: 0.3,
    defaultPricePerBdFt: 8900,
    defaultPricePerBoard: 98000,
  },
  {
    id: 'paraiso',
    name: 'Paraíso',
    baseColor: '#cfa97e',
    grainColor: '#a67f54',
    highlightColor: '#e4c59e',
    roughness: 0.48,
    knotIntensity: 0.25,
    defaultPricePerBdFt: 6500,
    defaultPricePerBoard: 82000,
  },
  {
    id: 'ebano',
    name: 'Fresno Negro',
    baseColor: '#292623',
    grainColor: '#151311',
    highlightColor: '#3f3a36',
    roughness: 0.45,
    knotIntensity: 0.2,
    defaultPricePerBdFt: 10200,
    defaultPricePerBoard: 110000,
  },
  {
    id: 'blanco',
    name: 'Laqueado Crema',
    baseColor: '#ece6da',
    grainColor: '#dcd3c4',
    highlightColor: '#f7f3eb',
    roughness: 0.32,
    knotIntensity: 0.04,
    defaultPricePerBdFt: 5800,
    defaultPricePerBoard: 64000,
  },
  {
    id: 'salvia',
    name: 'Verde Salvia',
    baseColor: '#6c7c6c',
    grainColor: '#566456',
    highlightColor: '#829382',
    roughness: 0.38,
    knotIntensity: 0.06,
    defaultPricePerBdFt: 6000,
    defaultPricePerBoard: 68000,
  },
];

export const HARDWARE_FINISHES = [
  { id: 'bronce', name: 'Bronce viejo', color: '#8a6b38', metalness: 0.82, roughness: 0.34 },
  { id: 'dorado', name: 'Dorado satín', color: '#c9a24b', metalness: 0.88, roughness: 0.24 },
  { id: 'hierro', name: 'Hierro negro', color: '#262524', metalness: 0.7, roughness: 0.5 },
  { id: 'niquel', name: 'Níquel cepillado', color: '#b9bec2', metalness: 0.85, roughness: 0.28 },
];

export const HARDWARE_STYLES = [
  { id: 'asa', name: 'Asa clásica' },
  { id: 'perilla', name: 'Perilla' },
  { id: 'manija', name: 'Manija recta' },
  { id: 'aro', name: 'Aro colgante' },
  { id: 'ninguno', name: 'Sin tirador' },
];

export const LEG_STYLES = [
  { id: 'cabriole', name: 'Cabriolé (Luis XV)' },
  { id: 'torneada', name: 'Torneada clásica' },
  { id: 'conica', name: 'Cónica nórdica' },
  { id: 'recta', name: 'Recta maciza' },
  { id: 'acanalada', name: 'Acanalada Déco' },
];

export const TOP_PROFILES = [
  { id: 'moldura', name: 'Moldura clásica' },
  { id: 'doble', name: 'Doble cornisa' },
  { id: 'biselada', name: 'Biselada' },
  { id: 'recta', name: 'Recta moderna' },
];

export const APRON_STYLES = [
  { id: 'onda', name: 'Onda Luis XV' },
  { id: 'arqueado', name: 'Arqueado' },
  { id: 'recto', name: 'Recto' },
  { id: 'ninguno', name: 'Sin faldón' },
];

export const CARVING_PATTERNS = [
  { id: 'none', name: 'Liso', desc: 'Madera sin tallado' },
  { id: 'floral', name: 'Floral clásico', desc: 'Rosetón y hojas acanto' },
  { id: 'straight', name: 'Líneas rectas', desc: 'Acanalado / varillado' },
  { id: 'geometric', name: 'Geométrico', desc: 'Rombos y rayos Art Déco' },
  { id: 'herringbone', name: 'Espiga', desc: 'Trazos diagonales en V' },
  { id: 'molding', name: 'Moldura tablero', desc: 'Marco clásico con florones' },
  { id: 'medallion', name: 'Medallón', desc: 'Óvalo central tallado' },
];

export const MODULE_TYPES = [
  { id: 'drawer', name: 'Cajón', short: 'Cajón' },
  { id: 'door_left', name: 'Puerta izq.', short: 'Puerta I' },
  { id: 'door_right', name: 'Puerta der.', short: 'Puerta D' },
  { id: 'glass_left', name: 'Vidriada izq.', short: 'Vidrio I' },
  { id: 'glass_right', name: 'Vidriada der.', short: 'Vidrio D' },
  { id: 'open', name: 'Estantes abiertos', short: 'Abierto' },
];

export const DOOR_OVERLAY_MODES = [
  { id: 'overlay', name: 'Superpuesta', hingeType: 'Bisagra recta (codo 0)', desc: 'Cubre el canto del lateral' },
  { id: 'half_overlay', name: 'Semisuperp.', hingeType: 'Bisagra semicodo (9 mm)', desc: 'Cubre medio canto' },
  { id: 'inset', name: 'Embutida', hingeType: 'Bisagra supercodo (16 mm)', desc: 'Al ras dentro del marco' },
];

export const DRAWER_SLIDE_TYPES = [
  { id: 'telescopica', name: 'Telescópica (12.7 mm/lado)', sideClearanceMm: 12.7 },
  { id: 'oculta', name: 'Oculta bajo cajón (10.5 mm)', sideClearanceMm: 10.5 },
  { id: 'madera', name: 'Guía de madera (2 mm/lado)', sideClearanceMm: 2.0 },
];

export function getHardwareTech(config) {
  const raw = config?.hardwareTech || {};
  return {
    doorOverlay: raw.doorOverlay || 'overlay',
    drawerSlideType: raw.drawerSlideType || 'telescopica',
    revealMm: Number.isFinite(Number(raw.revealMm)) ? Number(raw.revealMm) : 3,
  };
}

/**
 * Normalizes an array of relative weights to the desired length (defaulting to equal weights).
 */
export function normalizeWeights(weights, count) {
  if (!Array.isArray(weights) || weights.length !== count) {
    return Array.from({ length: count }, () => 1);
  }
  return weights.map((w) => {
    const num = Number(w);
    return Number.isFinite(num) && num > 0.15 ? num : 1;
  });
}

/**
 * Computes exact asymmetric column widths, row heights, divider positions, and cell centers (in cm).
 * Shared across the 3D builder, 2D orthogonal blueprints, and wood/cutlist calculator!
 */
export function getLayoutMetrics(config) {
  const cols = config.layout.columns;
  const rows = config.layout.rows;
  const T = config.thickness;
  const dividerT = T * 0.82;
  const railT = T * 0.65;

  const innerW = Math.max(20, config.width - T * 2);
  const innerH = Math.max(20, config.bodyHeight - T);

  const usableW = Math.max(10, innerW - dividerT * (cols - 1));
  const colWeights = normalizeWeights(config.layout.columnWeights, cols);
  const colWeightSum = colWeights.reduce((a, b) => a + b, 0);
  const colWidths = colWeights.map((w) => (w / colWeightSum) * usableW);

  // Column left edge & center relative to body center (X = 0)
  const colLefts = [];
  const colCenters = [];
  const dividerXs = [];
  let cursorX = -innerW / 2;
  for (let c = 0; c < cols; c++) {
    colLefts.push(cursorX);
    colCenters.push(cursorX + colWidths[c] / 2);
    cursorX += colWidths[c];
    if (c < cols - 1) {
      dividerXs.push(cursorX + dividerT / 2);
      cursorX += dividerT;
    }
  }

  // Row heights from top (row 0) to bottom (row rows-1)
  const rowWeights = normalizeWeights(config.layout.rowWeights, rows);
  const rowWeightSum = rowWeights.reduce((a, b) => a + b, 0);
  const rowHeights = rowWeights.map((w) => (w / rowWeightSum) * innerH);

  // Row top & center Y relative to carcass bottom (y = 0 at bottom of carcass; inner starts at y = T)
  const rowTops = [];
  const rowCenters = [];
  const railYs = [];
  let cursorY = T + innerH;
  for (let r = 0; r < rows; r++) {
    rowTops.push(cursorY);
    rowCenters.push(cursorY - rowHeights[r] / 2);
    cursorY -= rowHeights[r];
    if (r < rows - 1) {
      railYs.push(cursorY);
    }
  }

  return {
    cols,
    rows,
    innerW,
    innerH,
    dividerT,
    railT,
    colWeights,
    rowWeights,
    colWidths,
    colLefts,
    colCenters,
    dividerXs,
    rowHeights,
    rowTops,
    rowCenters,
    railYs,
  };
}

/**
 * Generates a normalized bay/module grid for given columns and rows.
 */
export function buildDefaultModules(columns, rows, defaultType = 'drawer') {
  const modules = [];
  for (let col = 0; col < columns; col++) {
    for (let row = 0; row < rows; row++) {
      let type = defaultType;
      if (defaultType === 'doors_pair') {
        type = col % 2 === 0 ? 'door_left' : 'door_right';
      } else if (defaultType === 'glass_pair') {
        type = col % 2 === 0 ? 'glass_left' : 'glass_right';
      }
      modules.push({
        id: `m-${col}-${row}`,
        col,
        row,
        type,
        shelves: type === 'drawer' ? 0 : 1,
        shelfTilt: 0,
        carvingOverride: null,
      });
    }
  }
  return modules;
}

export function resizeModules(existingModules, columns, rows) {
  const byCoord = new Map();
  existingModules.forEach((m) => byCoord.set(`${m.col}-${m.row}`, m));
  const next = [];
  for (let col = 0; col < columns; col++) {
    for (let row = 0; row < rows; row++) {
      const prev = byCoord.get(`${col}-${row}`);
      if (prev) {
        next.push({ ...prev, id: `m-${col}-${row}`, col, row });
      } else {
        const isSingleRow = rows === 1;
        next.push({
          id: `m-${col}-${row}`,
          col,
          row,
          type: isSingleRow ? (col % 2 === 0 ? 'door_left' : 'door_right') : 'drawer',
          shelves: isSingleRow ? 1 : 0,
          shelfTilt: 0,
          carvingOverride: null,
        });
      }
    }
  }
  return next;
}

export const FURNITURE_PRESETS = [
  {
    id: 'comoda-luis-xv',
    label: 'Cómoda Luis XV',
    subtitle: '6 patas · Tallado floral',
    config: {
      name: 'Cómoda Luis XV de 6 Patas',
      width: 145,
      bodyHeight: 68,
      depth: 48,
      thickness: 2.4,
      topProfile: 'moldura',
      topOverhang: 2.6,
      apronStyle: 'onda',
      wood: 'nogal',
      topWood: 'same',
      finishSheen: 'satinado',
      hardwareStyle: 'asa',
      hardwareFinish: 'bronce',
      legs: {
        count: 6,
        style: 'cabriole',
        height: 22,
        thickness: 5.8,
        tilt: 5,
        rotation: 0,
        fluted: false,
        brassFoot: false,
        overrides: {},
      },
      layout: {
        columns: 3,
        rows: 3,
        columnWeights: [1, 1.35, 1],
        rowWeights: [0.8, 1.05, 1.15],
        modules: buildDefaultModules(3, 3, 'drawer'),
      },
      carving: {
        pattern: 'floral',
        depth: 0.78,
        scale: 1.0,
        rotation: 0,
        patina: 0.52,
        applyFronts: true,
        applySides: true,
        applyApron: true,
      },
    },
  },
  {
    id: 'aparador-art-deco',
    label: 'Aparador Art Déco',
    subtitle: '6 patas · Geométrico',
    config: {
      name: 'Aparador Art Déco Geométrico',
      width: 170,
      bodyHeight: 62,
      depth: 46,
      thickness: 2.5,
      topProfile: 'biselada',
      topOverhang: 1.8,
      apronStyle: 'recto',
      wood: 'ebano',
      topWood: 'petiribi',
      finishSheen: 'satinado',
      hardwareStyle: 'manija',
      hardwareFinish: 'dorado',
      legs: {
        count: 6,
        style: 'acanalada',
        height: 24,
        thickness: 5.0,
        tilt: 8,
        rotation: 0,
        fluted: true,
        brassFoot: true,
        overrides: {},
      },
      layout: {
        columns: 4,
        rows: 1,
        columnWeights: [1, 1, 1, 1],
        rowWeights: [1],
        modules: [
          { id: 'm-0-0', col: 0, row: 0, type: 'door_left', shelves: 1, shelfTilt: 0, carvingOverride: null },
          { id: 'm-1-0', col: 1, row: 0, type: 'door_right', shelves: 1, shelfTilt: 0, carvingOverride: null },
          { id: 'm-2-0', col: 2, row: 0, type: 'door_left', shelves: 1, shelfTilt: 0, carvingOverride: null },
          { id: 'm-3-0', col: 3, row: 0, type: 'door_right', shelves: 1, shelfTilt: 0, carvingOverride: null },
        ],
      },
      carving: {
        pattern: 'geometric',
        depth: 0.82,
        scale: 1.05,
        rotation: 0,
        patina: 0.45,
        applyFronts: true,
        applySides: false,
        applyApron: false,
      },
    },
  },
  {
    id: 'comoda-provenzal',
    label: 'Cómoda Provenzal',
    subtitle: '4 patas · Asimétrica',
    config: {
      name: 'Cómoda Provenzal Patinada',
      width: 135,
      bodyHeight: 74,
      depth: 46,
      thickness: 2.4,
      topProfile: 'doble',
      topOverhang: 2.8,
      apronStyle: 'arqueado',
      wood: 'blanco',
      topWood: 'roble',
      finishSheen: 'mate',
      hardwareStyle: 'perilla',
      hardwareFinish: 'bronce',
      legs: {
        count: 4,
        style: 'torneada',
        height: 18,
        thickness: 6.0,
        tilt: 0,
        rotation: 0,
        fluted: false,
        brassFoot: false,
        overrides: {},
      },
      layout: {
        columns: 3,
        rows: 2,
        columnWeights: [0.85, 1.3, 0.85],
        rowWeights: [0.34, 0.66],
        modules: [
          { id: 'm-0-0', col: 0, row: 0, type: 'drawer', shelves: 0, shelfTilt: 0, carvingOverride: null },
          { id: 'm-0-1', col: 0, row: 1, type: 'door_left', shelves: 1, shelfTilt: 0, carvingOverride: null },
          { id: 'm-1-0', col: 1, row: 0, type: 'drawer', shelves: 0, shelfTilt: 0, carvingOverride: null },
          { id: 'm-1-1', col: 1, row: 1, type: 'drawer', shelves: 0, shelfTilt: 0, carvingOverride: null },
          { id: 'm-2-0', col: 2, row: 0, type: 'drawer', shelves: 0, shelfTilt: 0, carvingOverride: null },
          { id: 'm-2-1', col: 2, row: 1, type: 'door_right', shelves: 1, shelfTilt: 0, carvingOverride: null },
        ],
      },
      carving: {
        pattern: 'molding',
        depth: 0.72,
        scale: 1.0,
        rotation: 0,
        patina: 0.32,
        applyFronts: true,
        applySides: true,
        applyApron: false,
      },
    },
  },
  {
    id: 'bahiut-petiribi',
    label: 'Bahiut Acanalado',
    subtitle: '6 patas cónicas · Líneas rectas',
    config: {
      name: 'Bahiut Petiribí Varillado',
      width: 165,
      bodyHeight: 58,
      depth: 44,
      thickness: 2.2,
      topProfile: 'recta',
      topOverhang: 1.0,
      apronStyle: 'ninguno',
      wood: 'petiribi',
      topWood: 'same',
      finishSheen: 'mate',
      hardwareStyle: 'manija',
      hardwareFinish: 'hierro',
      legs: {
        count: 6,
        style: 'conica',
        height: 24,
        thickness: 4.8,
        tilt: 11,
        rotation: 0,
        fluted: false,
        brassFoot: false,
        overrides: {},
      },
      layout: {
        columns: 3,
        rows: 1,
        columnWeights: [1.15, 0.85, 1.15],
        rowWeights: [1],
        modules: [
          { id: 'm-0-0', col: 0, row: 0, type: 'door_left', shelves: 1, shelfTilt: 0, carvingOverride: null },
          { id: 'm-1-0', col: 1, row: 0, type: 'open', shelves: 2, shelfTilt: 0, carvingOverride: null },
          { id: 'm-2-0', col: 2, row: 0, type: 'door_right', shelves: 1, shelfTilt: 0, carvingOverride: null },
        ],
      },
      carving: {
        pattern: 'straight',
        depth: 0.85,
        scale: 1.15,
        rotation: 0,
        patina: 0.35,
        applyFronts: true,
        applySides: true,
        applyApron: false,
      },
    },
  },
  {
    id: 'vitrina-clasica',
    label: 'Vitrina de Estilo',
    subtitle: '4 patas · Puertas vidriadas',
    config: {
      name: 'Vitrina Clásica con Estantes',
      width: 110,
      bodyHeight: 142,
      depth: 42,
      thickness: 2.4,
      topProfile: 'doble',
      topOverhang: 3.0,
      apronStyle: 'onda',
      wood: 'cedro',
      topWood: 'same',
      finishSheen: 'satinado',
      hardwareStyle: 'aro',
      hardwareFinish: 'bronce',
      legs: {
        count: 4,
        style: 'cabriole',
        height: 20,
        thickness: 5.8,
        tilt: 4,
        rotation: 0,
        fluted: false,
        brassFoot: false,
        overrides: {},
      },
      layout: {
        columns: 2,
        rows: 2,
        columnWeights: [1, 1],
        rowWeights: [0.72, 0.28],
        modules: [
          { id: 'm-0-0', col: 0, row: 0, type: 'glass_left', shelves: 2, shelfTilt: 0, carvingOverride: null },
          { id: 'm-1-0', col: 1, row: 0, type: 'glass_right', shelves: 2, shelfTilt: 0, carvingOverride: null },
          { id: 'm-0-1', col: 0, row: 1, type: 'drawer', shelves: 0, shelfTilt: 0, carvingOverride: null },
          { id: 'm-1-1', col: 1, row: 1, type: 'drawer', shelves: 0, shelfTilt: 0, carvingOverride: null },
        ],
      },
      carving: {
        pattern: 'medallion',
        depth: 0.75,
        scale: 1.0,
        rotation: 0,
        patina: 0.48,
        applyFronts: true,
        applySides: true,
        applyApron: true,
      },
    },
  },
];

export function cloneConfig(cfg) {
  return JSON.parse(JSON.stringify(cfg));
}

export function getWoodById(id) {
  return WOOD_MATERIALS.find((w) => w.id === id) || WOOD_MATERIALS[0];
}

export function getHardwareFinishById(id) {
  return HARDWARE_FINISHES.find((h) => h.id === id) || HARDWARE_FINISHES[0];
}

export function getCarvingById(id) {
  return CARVING_PATTERNS.find((c) => c.id === id) || CARVING_PATTERNS[0];
}

export function getLegStyleById(id) {
  return LEG_STYLES.find((l) => l.id === id) || LEG_STYLES[0];
}

/**
 * Computes exact carpentry summary measurements for HUD and 3D Technical Blueprints.
 */
export function getTechnicalSpecs(config) {
  const legHeight = config.legs.count === 0 ? 8 : config.legs.height;
  const topThickness = config.thickness + (config.topProfile === 'doble' ? 1.8 : 0.6);
  const totalHeight = Math.round((legHeight + config.bodyHeight + topThickness) * 10) / 10;
  const totalWidth = Math.round((config.width + config.topOverhang * 2) * 10) / 10;
  const totalDepth = Math.round((config.depth + config.topOverhang * 1.4) * 10) / 10;

  const modules = config.layout.modules || [];
  const drawerCount = modules.filter((m) => m.type === 'drawer').length;
  const doorCount = modules.filter((m) => m.type.startsWith('door_')).length;
  const glassCount = modules.filter((m) => m.type.startsWith('glass_')).length;
  const openCount = modules.filter((m) => m.type === 'open').length;
  const shelfCount = modules.reduce((acc, m) => acc + (m.type === 'drawer' ? 0 : m.shelves || 0), 0);

  const metrics = getLayoutMetrics(config);
  const woodObj = getWoodById(config.wood);
  const topWoodObj = config.topWood === 'same' ? woodObj : getWoodById(config.topWood);

  return {
    totalWidth,
    totalHeight,
    totalDepth,
    bodyWidth: config.width,
    bodyHeight: config.bodyHeight,
    bodyDepth: config.depth,
    legHeight,
    topThickness: Math.round(topThickness * 10) / 10,
    colWidths: metrics.colWidths.map((w) => Math.round(w * 10) / 10),
    rowHeights: metrics.rowHeights.map((h) => Math.round(h * 10) / 10),
    drawerCount,
    doorCount,
    glassCount,
    openCount,
    shelfCount,
    woodName: woodObj.name,
    topWoodName: topWoodObj.name,
    legStyleName: config.legs.count === 0 ? 'Zócalo cerrado' : getLegStyleById(config.legs.style).name,
    carvingName: getCarvingById(config.carving.pattern).name,
    hardwareName: `${HARDWARE_STYLES.find((h) => h.id === config.hardwareStyle)?.name || ''} (${getHardwareFinishById(config.hardwareFinish).name})`,
  };
}
