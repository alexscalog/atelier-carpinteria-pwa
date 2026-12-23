/**
 * 2D Sheet Cut Optimizer (Guillotine / Shelf Bin Packing with Kerf & Grain Control)
 * Lays out rectangular furniture panels onto standard boards (e.g. 183 x 260 cm)
 * to minimize waste and produce visual workshop cutting diagrams.
 */

export function optimizeBoardCuts(parts, boardSpec, options = {}) {
  const {
    kerfCm = 0.3, // 3 mm circular saw blade kerf
    trimMarginCm = 1.0, // 1 cm perimeter edge trim
    respectGrain = true, // If true, keeps length aligned with board length (260/275 cm)
    includeRoles = ['body', 'top', 'drawer_box'],
  } = options;

  const usableL = boardSpec.length - trimMarginCm * 2;
  const usableW = boardSpec.width - trimMarginCm * 2;

  // Expand quantities into individual cut rectangles
  const rects = [];
  parts
    .filter((p) => !p.isSolidPost && includeRoles.includes(p.woodRole))
    .forEach((p) => {
      for (let i = 0; i < p.qty; i++) {
        // Normalize so l >= w if grain isn't strictly locked, otherwise keep lengthCm along board length
        const l = Math.min(usableL, Math.max(2, p.lengthCm));
        const w = Math.min(usableW, Math.max(2, p.widthCm));
        rects.push({
          id: `${p.name}_${i}`,
          label: p.name.replace(/\s*\(Col\s*(\d+),\s*Fila\s*(\d+)\)/i, ' ($1,$2)'),
          shortLabel: shortenCutLabel(p.name),
          category: p.category,
          lengthCm: l,
          widthCm: w,
          thicknessCm: p.thicknessCm,
          area: l * w,
        });
      }
    });

  // Sort largest-height/area first (BFD / Next-Fit Decreasing Height heuristic)
  rects.sort((a, b) => Math.max(b.widthCm, b.lengthCm) - Math.max(a.widthCm, a.lengthCm) || b.area - a.area);

  const sheets = [];

  const createSheet = (index) => ({
    index,
    lengthCm: boardSpec.length,
    widthCm: boardSpec.width,
    trimCm: trimMarginCm,
    shelves: [], // { y, height, cursorX }
    placements: [],
    usedAreaCm2: 0,
  });

  const tryPlaceOnSheet = (sheet, r) => {
    // Candidate orientations: [alongX (board length), alongY (board width), rotatedFlag]
    const candidates = [[r.lengthCm, r.widthCm, false]];
    if (!respectGrain && Math.abs(r.lengthCm - r.widthCm) > 0.5) {
      candidates.push([r.widthCm, r.lengthCm, true]);
    }

    // 1. Try existing shelves (best fit by height)
    let bestShelf = null;
    let bestCand = null;
    let bestWasteH = Infinity;

    for (const shelf of sheet.shelves) {
      for (const cand of candidates) {
        const [pw, ph, rotated] = cand;
        if (ph <= shelf.height + 0.001 && shelf.cursorX + pw <= usableL + 0.001) {
          const wasteH = shelf.height - ph;
          if (wasteH < bestWasteH) {
            bestWasteH = wasteH;
            bestShelf = shelf;
            bestCand = { pw, ph, rotated };
          }
        }
      }
    }

    if (bestShelf && bestCand) {
      sheet.placements.push({
        ...r,
        x: trimMarginCm + bestShelf.cursorX,
        y: trimMarginCm + bestShelf.y,
        w: bestCand.pw,
        h: bestCand.ph,
        rotated: bestCand.rotated,
      });
      bestShelf.cursorX += bestCand.pw + kerfCm;
      sheet.usedAreaCm2 += bestCand.pw * bestCand.ph;
      return true;
    }

    // 2. Open a new shelf below existing shelves
    const usedY = sheet.shelves.reduce((acc, s) => acc + s.height + kerfCm, 0);
    // Pick orientation that fits and uses minimum shelf height
    let chosen = null;
    for (const [pw, ph, rotated] of candidates) {
      if (pw <= usableL + 0.001 && usedY + ph <= usableW + 0.001) {
        if (!chosen || ph < chosen.ph) {
          chosen = { pw, ph, rotated };
        }
      }
    }

    if (chosen) {
      const newShelf = { y: usedY, height: chosen.ph, cursorX: chosen.pw + kerfCm };
      sheet.shelves.push(newShelf);
      sheet.placements.push({
        ...r,
        x: trimMarginCm,
        y: trimMarginCm + usedY,
        w: chosen.pw,
        h: chosen.ph,
        rotated: chosen.rotated,
      });
      sheet.usedAreaCm2 += chosen.pw * chosen.ph;
      return true;
    }

    return false;
  };

  rects.forEach((r) => {
    let placed = false;
    for (const sh of sheets) {
      if (tryPlaceOnSheet(sh, r)) {
        placed = true;
        break;
      }
    }
    if (!placed) {
      const nextSheet = createSheet(sheets.length + 1);
      tryPlaceOnSheet(nextSheet, r);
      sheets.push(nextSheet);
    }
  });

  const totalBoardAreaCm2 = sheets.length * boardSpec.length * boardSpec.width;
  const totalUsedCm2 = sheets.reduce((acc, s) => acc + s.usedAreaCm2, 0);
  const efficiencyPct = totalBoardAreaCm2 > 0 ? Math.round((totalUsedCm2 / totalBoardAreaCm2) * 1000) / 10 : 0;
  const wastePct = Math.round((100 - efficiencyPct) * 10) / 10;

  return {
    sheets: sheets.map((s) => ({
      ...s,
      efficiencyPct: Math.round((s.usedAreaCm2 / (s.lengthCm * s.widthCm)) * 1000) / 10,
    })),
    boardCount: sheets.length,
    pieceCount: rects.length,
    efficiencyPct,
    wastePct,
    kerfMm: Math.round(kerfCm * 10),
    respectGrain,
    boardSpec,
  };
}

function shortenCutLabel(name) {
  return name
    .replace('Laterales (izq. y der.)', 'Lateral')
    .replace('Piso base estructural', 'Piso')
    .replace('Divisores verticales internos', 'Divisor V')
    .replace('Travesaños horizontales', 'Travesaño')
    .replace('Faldón decorativo frontal', 'Faldón')
    .replace('Tapa superior con doble cornisa', 'Tapa')
    .replace('Tapa superior', 'Tapa')
    .replace('Estantes internos', 'Estante')
    .replace('Frente de cajón', 'Frente Caj.')
    .replace('Puerta batiente', 'Puerta')
    .replace('Marco puerta vidriada — parantes', 'Parante Vid.')
    .replace('Marco puerta vidriada — travesaños', 'Trav. Vid.')
    .replace('Caja cajón', 'Caja Caj.')
    .replace(' — laterales', ' Lat')
    .replace(' — trasera y frente int.', ' Tras/Fr')
    .replace(/\s*\(Col\s*(\d+),\s*Fila\s*(\d+)\)/i, ' $1-$2');
}
