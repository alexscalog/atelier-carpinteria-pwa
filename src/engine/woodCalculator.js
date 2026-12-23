import { getLayoutMetrics, getWoodById } from '../model/furnitureSchema';

export const STANDARD_BOARDS = [
  { id: '183x260', label: '183 × 260 cm (4,76 m²)', width: 183, length: 260, areaM2: 4.758 },
  { id: '183x275', label: '183 × 275 cm (5,03 m²)', width: 183, length: 275, areaM2: 5.0325 },
  { id: '122x244', label: '122 × 244 cm (2,98 m²)', width: 122, length: 244, areaM2: 2.9768 },
];

export const DEFAULT_PRICING = {
  currency: 'ARS', // 'ARS' | 'USD'
  materialMode: 'maciza', // 'maciza' | 'placa' | 'mixta'
  wastePct: 20,
  boardPreset: '183x260',
  // Editable unit prices (defaults oriented to Argentine workshop ARS reference; user can edit freely)
  pricePerBdFtBody: 9800,
  pricePerBdFtTop: 10500,
  pricePerBdFtLegs: 10500,
  pricePerBoardBody: 112000,
  pricePerBoardBack: 32000,
  pricePerDrawerSlidePair: 14500,
  pricePerHinge: 4200,
  pricePerHandle: 6800,
  pricePerGlassM2: 48000,
  pricePerFinishLiter: 34000,
  hourlyRate: 18000,
  laborHoursOverride: null, // null = auto-calculated from complexity
  marginPct: 35,
  depositPct: 50,
  deliveryDays: 25,
  validityDays: 15,
  quoteNotes: 'Incluye lustre artesanal en taller y herrajes seleccionados. No incluye flete.',
};

/**
 * Converts a finished wood thickness in cm into the commercial rough lumber thickness in inches
 * required before planing/jointing (cepillado y escuadrado).
 */
export function finishedCmToRoughInches(cm) {
  if (cm <= 2.1) return 1.0;
  if (cm <= 3.1) return 1.5;
  if (cm <= 4.4) return 2.0;
  if (cm <= 6.6) return 3.0;
  return 4.0;
}

export function formatRoughInches(inches) {
  if (inches === 1.5) return '1½"';
  return `${inches}"`;
}

/**
 * Computes exact board feet (pies tablares / p² de madera) for a piece:
 * 1 pie tablar = 30.48 cm × 30.48 cm × 1 pulgada (2.54 cm).
 */
function calcBoardFeet(lengthCm, widthCm, roughInches, qty) {
  return ((lengthCm / 30.48) * (widthCm / 30.48) * roughInches) * qty;
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * Full Parametric Cutlist, Wood Volume (pies tablares + m² + placas), Hardware, Finish & Costing Engine.
 */
export function calculateWoodAndQuote(config, pricingInput = {}) {
  const pricing = { ...DEFAULT_PRICING, ...pricingInput };
  const metrics = getLayoutMetrics(config);
  const bodyWood = getWoodById(config.wood);
  const topWood = config.topWood === 'same' ? bodyWood : getWoodById(config.topWood);

  const W = config.width;
  const BH = config.bodyHeight;
  const D = config.depth;
  const T = config.thickness;
  const sideH = round1(BH - T);
  const overhang = config.topOverhang;
  const topW = round1(W + overhang * 2);
  const topD = round1(D + overhang * 1.4);
  const topThick = round1(T + (config.topProfile === 'doble' ? 1.8 : 0.4));

  const parts = [];

  const addPart = ({
    category,
    name,
    qty,
    lengthCm,
    widthCm,
    thicknessCm,
    woodRole, // 'body' | 'top' | 'legs' | 'drawer_box' | 'back'
    woodName,
    customRoughInches = null,
    isSolidPost = false,
  }) => {
    const L = Math.max(1, round1(lengthCm));
    const A = Math.max(1, round1(widthCm));
    const e = Math.max(0.5, round1(thicknessCm));
    const roughIn = customRoughInches ?? finishedCmToRoughInches(e);
    const areaM2 = (L * A * qty) / 10000;
    const bdFtNet = isSolidPost
      ? calcBoardFeet(L, roughIn * 2.54, roughIn, qty)
      : calcBoardFeet(L, A, roughIn, qty);

    parts.push({
      category,
      name,
      qty,
      lengthCm: L,
      widthCm: A,
      thicknessCm: e,
      roughInches: roughIn,
      roughLabel: isSolidPost ? `${formatRoughInches(roughIn)} × ${formatRoughInches(roughIn)}` : formatRoughInches(roughIn),
      woodRole,
      woodName,
      areaM2: round2(areaM2),
      bdFtNet: round2(bdFtNet),
      isSolidPost,
    });
  };

  // 1. ESTRUCTURA / CUERPO
  addPart({
    category: 'Estructura',
    name: 'Laterales (izq. y der.)',
    qty: 2,
    lengthCm: sideH,
    widthCm: D,
    thicknessCm: T,
    woodRole: 'body',
    woodName: bodyWood.name,
  });

  addPart({
    category: 'Estructura',
    name: 'Piso base estructural',
    qty: 1,
    lengthCm: W,
    widthCm: D,
    thicknessCm: T,
    woodRole: 'body',
    woodName: bodyWood.name,
  });

  if (metrics.cols > 1) {
    addPart({
      category: 'Estructura',
      name: 'Divisores verticales internos',
      qty: metrics.cols - 1,
      lengthCm: metrics.innerH,
      widthCm: round1(D - T * 1.4),
      thicknessCm: round1(metrics.dividerT),
      woodRole: 'body',
      woodName: bodyWood.name,
    });
  }

  if (metrics.rows > 1) {
    addPart({
      category: 'Estructura',
      name: 'Travesaños horizontales',
      qty: metrics.rows - 1,
      lengthCm: round1(metrics.innerW),
      widthCm: round1(D - T * 1.4),
      thicknessCm: round1(metrics.railT),
      woodRole: 'body',
      woodName: bodyWood.name,
    });
  }

  if (config.apronStyle !== 'ninguno' && config.legs.count > 0) {
    const apronH = Math.min(config.legs.height * 0.38, 7.5);
    addPart({
      category: 'Estructura',
      name: 'Faldón decorativo frontal',
      qty: 1,
      lengthCm: round1(W - T * 0.5),
      widthCm: round1(apronH),
      thicknessCm: round1(T * 0.72),
      woodRole: 'body',
      woodName: bodyWood.name,
    });
  }

  // 2. TAPA SUPERIOR
  addPart({
    category: 'Tapa',
    name: config.topProfile === 'doble' ? 'Tapa superior con doble cornisa' : 'Tapa superior',
    qty: 1,
    lengthCm: topW,
    widthCm: topD,
    thicknessCm: topThick,
    woodRole: config.topWood === 'same' ? 'body' : 'top',
    woodName: topWood.name,
  });

  // 3. FONDO TRASERO (placa fina 6–9 mm)
  addPart({
    category: 'Fondo',
    name: 'Fondo trasero (terciado / MDF)',
    qty: 1,
    lengthCm: round1(W - T * 1.2),
    widthCm: sideH,
    thicknessCm: 0.9,
    woodRole: 'back',
    woodName: 'Terciado / MDF 9 mm',
    customRoughInches: 0.5,
  });

  // 4. MÓDULOS: FRENTES, CAJAS DE CAJONES, ESTANTES Y VIDRIOS (con holguras técnicas exactas)
  const hwTech = config.hardwareTech || { doorOverlay: 'overlay', drawerSlideType: 'telescopica', revealMm: 3 };
  const revealCm = (hwTech.revealMm ?? 3) / 10; // mm -> cm
  const slideClearPerSideCm =
    hwTech.drawerSlideType === 'madera' ? 0.2 : hwTech.drawerSlideType === 'oculta' ? 1.05 : 1.27;
  // Overlay adds partial/full cover over stiles/dividers; inset sits flush inside opening minus reveal!
  const overlayBonusW =
    hwTech.doorOverlay === 'overlay'
      ? T * 0.72
      : hwTech.doorOverlay === 'half_overlay'
        ? T * 0.36
        : -revealCm * 2;
  const overlayBonusH =
    hwTech.doorOverlay === 'overlay'
      ? T * 0.4
      : hwTech.doorOverlay === 'half_overlay'
        ? T * 0.2
        : -revealCm * 2;

  const frontT = round1(Math.min(T * 0.85, 2.2));
  const shelfT = round1(Math.min(T * 0.75, 1.8));
  const shelfD = round1(D - T * 2.1 - (hwTech.doorOverlay === 'inset' ? frontT + 0.5 : 0));

  let drawerCount = 0;
  let doorCount = 0;
  let glassDoorCount = 0;
  let totalHandles = 0;
  let totalHinges = 0;
  let glassAreaM2 = 0;

  (config.layout.modules || []).forEach((mod) => {
    const openingW = metrics.colWidths[mod.col];
    const openingH = metrics.rowHeights[mod.row];
    const modW = round1(Math.max(8, openingW + overlayBonusW - revealCm));
    const modH = round1(Math.max(8, openingH + overlayBonusH - revealCm));

    // Internal shelves
    if (mod.type !== 'drawer' && mod.shelves > 0) {
      addPart({
        category: 'Estantes',
        name: `Estantes internos (Col ${mod.col + 1}, Fila ${mod.row + 1})`,
        qty: mod.shelves,
        lengthCm: round1(openingW - 0.3),
        widthCm: shelfD,
        thicknessCm: shelfT,
        woodRole: 'body',
        woodName: bodyWood.name,
      });
    }

    if (mod.type === 'drawer') {
      drawerCount += 1;
      if (config.hardwareStyle !== 'ninguno') {
        totalHandles += modW > 62 ? 2 : 1;
      }

      addPart({
        category: 'Frentes',
        name: `Frente cajón (${mod.col + 1},${mod.row + 1}) [${hwTech.doorOverlay === 'inset' ? 'Emb.' : 'Sup.'}]`,
        qty: 1,
        lengthCm: modW,
        widthCm: modH,
        thicknessCm: frontT,
        woodRole: 'body',
        woodName: bodyWood.name,
      });

      // Exact inner drawer box width accounting for selected drawer slide clearance (e.g. 2 × 12.7 mm = 2.54 cm!)
      const boxD = round1(D - T * 2.2 - (hwTech.doorOverlay === 'inset' ? frontT : 0));
      const boxH = round1(Math.max(7, openingH * 0.72));
      const boxW = round1(Math.max(8, openingW - slideClearPerSideCm * 2));

      addPart({
        category: 'Interiores (Cajones)',
        name: `Caja cajón (${mod.col + 1},${mod.row + 1}) — laterales`,
        qty: 2,
        lengthCm: boxD,
        widthCm: boxH,
        thicknessCm: 1.5,
        woodRole: 'drawer_box',
        woodName: 'Madera / Guatambú 15 mm',
      });
      addPart({
        category: 'Interiores (Cajones)',
        name: `Caja cajón (${mod.col + 1},${mod.row + 1}) — trasera y frente int.`,
        qty: 2,
        lengthCm: round1(Math.max(5, boxW - 3.0)), // Inside two 1.5 cm drawer sides
        widthCm: boxH,
        thicknessCm: 1.5,
        woodRole: 'drawer_box',
        woodName: 'Madera / Guatambú 15 mm',
      });
      addPart({
        category: 'Fondo',
        name: `Fondo de cajón (${mod.col + 1},${mod.row + 1})`,
        qty: 1,
        lengthCm: round1(Math.max(5, boxW - 1.4)),
        widthCm: round1(Math.max(5, boxD - 1.4)),
        thicknessCm: 0.6,
        woodRole: 'back',
        woodName: 'Terciado / MDF 6 mm',
        customRoughInches: 0.5,
      });
    } else if (mod.type.startsWith('door_')) {
      doorCount += 1;
      if (config.hardwareStyle !== 'ninguno') totalHandles += 1;
      totalHinges += modH > 85 ? 3 : 2;

      addPart({
        category: 'Frentes',
        name: `Puerta batiente (Col ${mod.col + 1}, Fila ${mod.row + 1})`,
        qty: 1,
        lengthCm: modH,
        widthCm: modW,
        thicknessCm: frontT,
        woodRole: 'body',
        woodName: bodyWood.name,
      });
    } else if (mod.type.startsWith('glass_')) {
      glassDoorCount += 1;
      if (config.hardwareStyle !== 'ninguno') totalHandles += 1;
      totalHinges += modH > 85 ? 3 : 2;

      const stileW = Math.min(4.2, modW * 0.16);
      const railH = Math.min(4.2, modH * 0.12);

      // Stiles (2) + Rails (2)
      addPart({
        category: 'Frentes',
        name: `Marco puerta vidriada — parantes (${mod.col + 1},${mod.row + 1})`,
        qty: 2,
        lengthCm: modH,
        widthCm: round1(stileW),
        thicknessCm: frontT,
        woodRole: 'body',
        woodName: bodyWood.name,
      });
      addPart({
        category: 'Frentes',
        name: `Marco puerta vidriada — travesaños (${mod.col + 1},${mod.row + 1})`,
        qty: 2,
        lengthCm: round1(modW - stileW * 2),
        widthCm: round1(railH),
        thicknessCm: frontT,
        woodRole: 'body',
        woodName: bodyWood.name,
      });

      const gw = Math.max(4, modW - stileW * 2 + 0.6);
      const gh = Math.max(4, modH - railH * 2 + 0.6);
      glassAreaM2 += (gw * gh) / 10000;
    }
  });

  // 5. PATAS O ZÓCALO
  if (config.legs.count === 0) {
    addPart({
      category: 'Patas / Base',
      name: 'Zócalo perimetral frontal y trasero',
      qty: 2,
      lengthCm: round1(W - 4.4),
      widthCm: 8,
      thicknessCm: T,
      woodRole: 'body',
      woodName: bodyWood.name,
    });
    addPart({
      category: 'Patas / Base',
      name: 'Zócalo perimetral laterales',
      qty: 2,
      lengthCm: round1(D - 4.4),
      widthCm: 8,
      thicknessCm: T,
      woodRole: 'body',
      woodName: bodyWood.name,
    });
  } else {
    // Group legs by (height, thickness, style) in case of individual overrides
    const legCount = config.legs.count;
    const overrides = config.legs.overrides || {};
    const legGroups = new Map();

    const perRow = legCount / 2;
    ['front', 'back'].forEach((side) => {
      for (let i = 0; i < perRow; i++) {
        const legId = `leg-${side}-${i}`;
        const ov = overrides[legId] || {};
        const lh = ov.height ?? config.legs.height;
        const lt = ov.thickness ?? config.legs.thickness;
        // Cabriole legs need slightly wider rough stock for the S-curve sweep
        const style = ov.style ?? config.legs.style;
        const effectiveBlankThick = style === 'cabriole' ? lt * 1.35 : lt;
        const roughIn = finishedCmToRoughInches(effectiveBlankThick);
        const key = `${lh}_${round1(lt)}_${roughIn}_${style}`;
        const prev = legGroups.get(key) || { lh, lt, roughIn, style, qty: 0 };
        prev.qty += 1;
        legGroups.set(key, prev);
      }
    });

    legGroups.forEach((g) => {
      addPart({
        category: 'Patas / Escuadrías',
        name: `Patas ${g.style} (escuadría maciza)`,
        qty: g.qty,
        lengthCm: round1(g.lh + 3), // +3 cm tenon/cutting allowance
        widthCm: round1(g.lt),
        thicknessCm: round1(g.lt),
        woodRole: 'legs',
        woodName: bodyWood.name,
        customRoughInches: g.roughIn,
        isSolidPost: true,
      });
    });
  }

  // =========================================================================
  // AGGREGATIONS BY THICKNESS & WOOD ROLE
  // =========================================================================
  const wasteMult = 1 + (pricing.wastePct || 0) / 100;
  const boardSpec = STANDARD_BOARDS.find((b) => b.id === pricing.boardPreset) || STANDARD_BOARDS[0];

  const groupMap = new Map();
  parts.forEach((p) => {
    const key = `${p.woodRole}_${p.thicknessCm}_${p.roughLabel}`;
    if (!groupMap.has(key)) {
      groupMap.set(key, {
        key,
        woodRole: p.woodRole,
        woodName: p.woodName,
        thicknessCm: p.thicknessCm,
        roughLabel: p.roughLabel,
        isSolidPost: p.isSolidPost,
        pieceCount: 0,
        areaM2Net: 0,
        bdFtNet: 0,
      });
    }
    const g = groupMap.get(key);
    g.pieceCount += p.qty;
    g.areaM2Net += p.areaM2;
    g.bdFtNet += p.bdFtNet;
  });

  const groupsByThickness = Array.from(groupMap.values()).map((g) => ({
    ...g,
    areaM2Net: round2(g.areaM2Net),
    areaM2Gross: round2(g.areaM2Net * wasteMult),
    bdFtNet: round2(g.bdFtNet),
    bdFtGross: round2(g.bdFtNet * wasteMult),
  }));

  // Role totals
  const sumRole = (roles, field) =>
    parts.filter((p) => roles.includes(p.woodRole)).reduce((acc, p) => acc + p[field], 0);

  const bdFtBodyNet = round2(sumRole(['body', 'drawer_box'], 'bdFtNet'));
  const bdFtTopNet = round2(sumRole(['top'], 'bdFtNet'));
  const bdFtLegsNet = round2(sumRole(['legs'], 'bdFtNet'));
  const bdFtTotalNet = round2(bdFtBodyNet + bdFtTopNet + bdFtLegsNet);
  const bdFtTotalGross = round2(bdFtTotalNet * wasteMult);

  const areaPanelNet = round2(sumRole(['body', 'top', 'drawer_box'], 'areaM2'));
  const areaPanelGross = round2(areaPanelNet * wasteMult);
  const boardsNeededBody = Math.max(1, Math.ceil(areaPanelGross / boardSpec.areaM2));

  const areaBackNet = round2(sumRole(['back'], 'areaM2'));
  const areaBackGross = round2(areaBackNet * 1.15);
  const boardsNeededBack = areaBackNet > 0 ? Math.max(1, Math.ceil(areaBackGross / boardSpec.areaM2)) : 0;

  // Recommended telescopic slide length in cm based on body depth
  const availDepth = D - T * 2.5;
  const standardSlideLengths = [25, 30, 35, 40, 45, 50, 55, 60];
  let slideLengthCm = 35;
  for (const sl of standardSlideLengths) {
    if (sl <= availDepth) slideLengthCm = sl;
  }

  // Finishing surface (exterior + exposed fronts/top/legs, 2 sides where applicable)
  const finishAreaM2 = round2(areaPanelNet * 1.55 + (config.legs.count > 0 ? config.legs.count * 0.08 : 0.25));
  const finishLiters = round2(Math.max(0.35, finishAreaM2 * 0.24));

  // Auto-estimated labor hours based on real workshop effort
  const legHourFactor = config.legs.style === 'cabriole' ? 1.4 : config.legs.style === 'torneada' ? 0.9 : 0.45;
  const carvingHours =
    config.carving.pattern === 'none'
      ? 0
      : config.carving.pattern === 'floral' || config.carving.pattern === 'medallion'
        ? 6.5
        : config.carving.pattern === 'geometric'
          ? 4.5
          : 2.8;
  const autoLaborHours = round1(
    8 +
      drawerCount * 2.2 +
      doorCount * 1.8 +
      glassDoorCount * 2.6 +
      config.legs.count * legHourFactor +
      carvingHours +
      (config.topProfile === 'doble' ? 2.5 : config.topProfile === 'moldura' ? 1.5 : 0.5)
  );
  const laborHours = pricing.laborHoursOverride !== null && pricing.laborHoursOverride !== ''
    ? Number(pricing.laborHoursOverride)
    : autoLaborHours;

  // =========================================================================
  // COST & CLIENT QUOTE CALCULATION
  // =========================================================================
  let woodCost = 0;
  if (pricing.materialMode === 'maciza') {
    woodCost =
      bdFtBodyNet * wasteMult * pricing.pricePerBdFtBody +
      bdFtTopNet * wasteMult * pricing.pricePerBdFtTop +
      bdFtLegsNet * wasteMult * pricing.pricePerBdFtLegs +
      boardsNeededBack * pricing.pricePerBoardBack;
  } else if (pricing.materialMode === 'placa') {
    woodCost =
      boardsNeededBody * pricing.pricePerBoardBody +
      bdFtLegsNet * wasteMult * pricing.pricePerBdFtLegs +
      boardsNeededBack * pricing.pricePerBoardBack;
  } else {
    // 'mixta': body in veneered board + solid wood top & legs
    const bodyOnlyAreaGross = round2(sumRole(['body', 'drawer_box'], 'areaM2') * wasteMult);
    const bodyBoards = Math.max(1, Math.ceil(bodyOnlyAreaGross / boardSpec.areaM2));
    const topBdFtForSolid = config.topWood === 'same' ? round2(parts.filter((p) => p.category === 'Tapa').reduce((a, p) => a + p.bdFtNet, 0)) : bdFtTopNet;
    woodCost =
      bodyBoards * pricing.pricePerBoardBody +
      topBdFtForSolid * wasteMult * pricing.pricePerBdFtTop +
      bdFtLegsNet * wasteMult * pricing.pricePerBdFtLegs +
      boardsNeededBack * pricing.pricePerBoardBack;
  }

  const hardwareCost =
    drawerCount * pricing.pricePerDrawerSlidePair +
    totalHinges * pricing.pricePerHinge +
    totalHandles * pricing.pricePerHandle;

  const glassCost = round2(glassAreaM2) * pricing.pricePerGlassM2;
  const finishCost = finishLiters * pricing.pricePerFinishLiter;
  const laborCost = laborHours * pricing.hourlyRate;

  const directMaterialsCost = Math.round(woodCost + hardwareCost + glassCost + finishCost);
  const totalWorkshopCost = Math.round(directMaterialsCost + laborCost);
  const marginAmount = Math.round(totalWorkshopCost * ((pricing.marginPct || 0) / 100));
  const clientFinalPrice = Math.round((totalWorkshopCost + marginAmount) / 100) * 100; // Clean rounding
  const depositAmount = Math.round(clientFinalPrice * ((pricing.depositPct || 50) / 100));

  return {
    parts,
    groupsByThickness,
    summary: {
      totalPieces: parts.reduce((acc, p) => acc + p.qty, 0),
      bdFtBodyNet,
      bdFtTopNet,
      bdFtLegsNet,
      bdFtTotalNet,
      bdFtTotalGross,
      areaPanelNet,
      areaPanelGross,
      areaBackNet,
      boardsNeededBody,
      boardsNeededBack,
      boardSpec,
      wastePct: pricing.wastePct,
    },
    hardware: {
      drawerCount,
      slideLengthCm,
      doorCount,
      glassDoorCount,
      totalHinges,
      totalHandles,
      glassAreaM2: round2(glassAreaM2),
      finishAreaM2,
      finishLiters,
    },
    quote: {
      currency: pricing.currency,
      materialMode: pricing.materialMode,
      woodCost: Math.round(woodCost),
      hardwareCost: Math.round(hardwareCost),
      glassCost: Math.round(glassCost),
      finishCost: Math.round(finishCost),
      directMaterialsCost,
      autoLaborHours,
      laborHours,
      laborCost: Math.round(laborCost),
      totalWorkshopCost,
      marginPct: pricing.marginPct,
      marginAmount,
      clientFinalPrice,
      depositPct: pricing.depositPct,
      depositAmount,
      deliveryDays: pricing.deliveryDays,
      validityDays: pricing.validityDays,
      quoteNotes: pricing.quoteNotes,
    },
  };
}

export function formatMoney(amount, currency = 'ARS') {
  const num = Math.round(Number(amount) || 0);
  if (currency === 'USD') {
    return `US$ ${num.toLocaleString('es-AR')}`;
  }
  return `$ ${num.toLocaleString('es-AR')}`;
}
