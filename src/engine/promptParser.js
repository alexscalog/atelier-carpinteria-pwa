import {
  FURNITURE_PRESETS,
  cloneConfig,
  resizeModules,
  buildDefaultModules,
} from '../model/furnitureSchema';

function normalizeText(str) {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Parses a natural-language Spanish carpentry prompt and applies changes to the parametric furniture config.
 * Works 100% offline inside the PWA (zero API cost), and is structured so a cloud LLM can replace/augment it later.
 */
export function applyPromptToFurniture(promptText, currentConfig) {
  const raw = (promptText || '').trim();
  if (!raw) {
    return { nextConfig: currentConfig, uiActions: {}, changes: [], matched: false };
  }

  const text = normalizeText(raw);
  let next = cloneConfig(currentConfig);
  const changes = [];
  const uiActions = {};

  // 1. Check base style / typology presets ONLY when explicitly requesting a full style
  const wantsPreset =
    /\b(nueva|nuevo|crea|crear|hace|hacer|disena|disenar|armar|arma|quiero una|quiero un|estilo|como una|comoda|aparador|bahiut|vitrina)\b/.test(
      text
    );

  if (wantsPreset) {
    if (/\b(luis\s*xv|luis\s*15|francesa|barroca)\b/.test(text)) {
      next = cloneConfig(FURNITURE_PRESETS[0].config);
      changes.push('Base: Cómoda Luis XV');
    } else if (/\b(art\s*deco|deco)\b/.test(text)) {
      next = cloneConfig(FURNITURE_PRESETS[1].config);
      changes.push('Base: Aparador Art Déco');
    } else if (/\b(provenzal|campo|vintage)\b/.test(text)) {
      next = cloneConfig(FURNITURE_PRESETS[2].config);
      changes.push('Base: Cómoda Provenzal');
    } else if (/\b(nordic[oa]|escandinav[oa]|bahiut|minimalista)\b/.test(text)) {
      next = cloneConfig(FURNITURE_PRESETS[3].config);
      changes.push('Base: Bahiut Nórdico');
    } else if (/\b(vitrina|cristalero|biblioteca)\b/.test(text)) {
      next = cloneConfig(FURNITURE_PRESETS[4].config);
      changes.push('Base: Vitrina de estilo');
    } else if (/\baparador\b/.test(text) && !/\bcomoda\b/.test(text)) {
      next.width = Math.max(next.width, 165);
      next.bodyHeight = Math.min(next.bodyHeight, 65);
      changes.push('Proporción de aparador');
    }
  }

  // 2. Explicit Dimensions (cm or m)
  const parseLengthCm = (valStr, unitStr) => {
    const num = parseFloat(valStr.replace(',', '.'));
    if (Number.isNaN(num)) return null;
    if (unitStr && unitStr.startsWith('m') && unitStr !== 'mm') return Math.round(num * 100);
    if (unitStr === 'mm') return Math.round(num / 10);
    return Math.round(num);
  };

  const widthMatch =
    text.match(/(?:ancho|largo)\s*(?:de)?\s*(\d+(?:[.,]\d+)?)\s*(cm|mm|m)?/) ||
    text.match(/(\d+(?:[.,]\d+)?)\s*(cm|m)\s*(?:de\s*)?(?:ancho|largo)/);
  if (widthMatch) {
    const cm = parseLengthCm(widthMatch[1], widthMatch[2] || 'cm');
    if (cm && cm >= 60 && cm <= 240) {
      next.width = cm;
      changes.push(`Ancho: ${cm} cm`);
    }
  }

  const heightMatch =
    text.match(/(?:alto|altura)\s*(?:de)?\s*(\d+(?:[.,]\d+)?)\s*(cm|mm|m)?/) ||
    text.match(/(\d+(?:[.,]\d+)?)\s*(cm|m)\s*(?:de\s*)?(?:alto|altura)/);
  if (heightMatch) {
    const cm = parseLengthCm(heightMatch[1], heightMatch[2] || 'cm');
    if (cm && cm >= 55 && cm <= 200) {
      const targetBody = Math.max(40, Math.min(160, cm - (next.legs.count === 0 ? 8 : next.legs.height) - 3));
      next.bodyHeight = Math.round(targetBody);
      changes.push(`Altura total aprox.: ${cm} cm`);
    }
  }

  const depthMatch =
    text.match(/(?:profundidad|profundo|fondo)\s*(?:de)?\s*(\d+(?:[.,]\d+)?)\s*(cm|mm|m)?/) ||
    text.match(/(\d+(?:[.,]\d+)?)\s*(cm|m)\s*(?:de\s*)?(?:profundidad|profundo|fondo)/);
  if (depthMatch) {
    const cm = parseLengthCm(depthMatch[1], depthMatch[2] || 'cm');
    if (cm && cm >= 30 && cm <= 75) {
      next.depth = cm;
      changes.push(`Profundidad: ${cm} cm`);
    }
  }

  // Relative size adjustments
  if (/\bmas\s+anch[oa]\b|\bagrandar\b/.test(text)) {
    next.width = Math.min(240, next.width + 20);
    changes.push(`Más ancho (${next.width} cm)`);
  }
  if (/\bmas\s+angost[oa]\b|\bmas\s+chic[oa]\b/.test(text)) {
    next.width = Math.max(65, next.width - 20);
    changes.push(`Más angosto (${next.width} cm)`);
  }
  if (/\bmas\s+alt[oa]\b/.test(text) && !/patas\s+mas\s+altas/.test(text)) {
    next.bodyHeight = Math.min(160, next.bodyHeight + 16);
    changes.push(`Más alto (cuerpo ${next.bodyHeight} cm)`);
  }
  if (/\bmas\s+baj[oa]\b/.test(text) && !/patas\s+mas\s+bajas/.test(text)) {
    next.bodyHeight = Math.max(40, next.bodyHeight - 14);
    changes.push(`Más bajo (cuerpo ${next.bodyHeight} cm)`);
  }

  // 3. Legs: count, style, inclination, orientation, height
  if (/\b(sin\s+patas|zocalo|base\s+cerrada)\b/.test(text)) {
    next.legs.count = 0;
    changes.push('Base con zócalo cerrado');
  } else {
    const legCountMatch = text.match(/\b([468])\s*patas\b/);
    if (legCountMatch) {
      next.legs.count = parseInt(legCountMatch[1], 10);
      changes.push(`${next.legs.count} patas`);
    } else if (/\bagrega(?:r)?\s*2\s*patas\b|\bdos\s+patas\s+mas\b/.test(text)) {
      next.legs.count = next.legs.count === 0 ? 4 : Math.min(8, next.legs.count + 2);
      changes.push(`Ahora ${next.legs.count} patas`);
    }
  }

  if (/\b(cabriole|curvas|curvadas|luis\s*xv)\b/.test(text)) {
    next.legs.style = 'cabriole';
    changes.push('Patas cabriolé (Luis XV)');
  } else if (/\btornead[oa]s?\b/.test(text)) {
    next.legs.style = 'torneada';
    changes.push('Patas torneadas');
  } else if (/\bconic[oa]s?\b/.test(text)) {
    next.legs.style = 'conica';
    changes.push('Patas cónicas');
  } else if (/\bacanalad[oa]s?\b/.test(text) && /pata/.test(text)) {
    next.legs.style = 'acanalada';
    changes.push('Patas acanaladas');
  } else if (/\bpatas\s+rectas\b/.test(text)) {
    next.legs.style = 'recta';
    changes.push('Patas rectas');
  }

  const tiltMatch = text.match(/(?:inclinad[oa]s?|inclinacion|angulo)\s*(?:de|a)?\s*(\d{1,2})\s*(?:grados|°)?/);
  if (tiltMatch) {
    const deg = Math.min(20, Math.max(0, parseInt(tiltMatch[1], 10)));
    next.legs.tilt = deg;
    changes.push(`Inclinación de patas: ${deg}°`);
  } else if (/\bpatas\s+(?:levemente\s+|un\s+poco\s+)?inclinadas\b|\binclinadas\s+hacia\s+afuera\b/.test(text)) {
    next.legs.tilt = 11;
    changes.push('Patas inclinadas 11°');
  } else if (/\bpatas\s+(?:derechas|verticales|sin\s+inclinacion)\b/.test(text)) {
    next.legs.tilt = 0;
    changes.push('Patas verticales (0°)');
  }

  const legRotMatch = text.match(/patas\s+(?:rotadas|giradas|orientadas)\s*(?:a|de)?\s*(\d{1,2})/);
  if (legRotMatch) {
    next.legs.rotation = Math.min(90, parseInt(legRotMatch[1], 10));
    changes.push(`Orientación de patas: ${next.legs.rotation}°`);
  }

  if (/\bpatas\s+mas\s+altas\b/.test(text)) {
    next.legs.height = Math.min(45, next.legs.height + 8);
    changes.push(`Patas más altas (${next.legs.height} cm)`);
  } else if (/\bpatas\s+mas\s+bajas\b|\bpatas\s+cortas\b/.test(text)) {
    next.legs.height = Math.max(10, next.legs.height - 8);
    changes.push(`Patas más bajas (${next.legs.height} cm)`);
  }

  if (/\bregatones?\b|\bpuntas?\s+(?:de\s+)?(?:bronce|doradas)\b/.test(text)) {
    next.legs.brassFoot = true;
    changes.push('Regatones metálicos en patas');
  }

  // 4. Carvings / Engravings (Tallados y grabados)
  if (/\b(sin\s+grabado|sin\s+tallado|liso|lisos|lisa|lisas)\b/.test(text)) {
    next.carving.pattern = 'none';
    changes.push('Frentes lisos (sin grabado)');
  } else if (/\b(floral|florales|flores|botanic[oa]|hojas|acanto)\b/.test(text)) {
    next.carving.pattern = 'floral';
    next.carving.applyFronts = true;
    changes.push('Grabado floral clásico');
  } else if (/\b(geometric[oa]s?|rombos?|rayos?)\b/.test(text)) {
    next.carving.pattern = 'geometric';
    next.carving.applyFronts = true;
    changes.push('Grabado geométrico Art Déco');
  } else if (/\b(espiga|chevron|diagonales?)\b/.test(text)) {
    next.carving.pattern = 'herringbone';
    next.carving.applyFronts = true;
    changes.push('Grabado en espiga');
  } else if (/\b(lineas\s+rectas|acanalad[oa]|varillad[oa]|rayas\s+rectas|ranurad[oa])\b/.test(text)) {
    next.carving.pattern = 'straight';
    next.carving.applyFronts = true;
    changes.push('Grabado de líneas rectas');
  } else if (/\b(moldura|tablero|marcos?|boiserie)\b/.test(text) && !/tapa\s+moldurada/.test(text)) {
    next.carving.pattern = 'molding';
    next.carving.applyFronts = true;
    changes.push('Tallado de moldura clásica');
  } else if (/\b(medallon|ovalo)\b/.test(text)) {
    next.carving.pattern = 'medallion';
    next.carving.applyFronts = true;
    changes.push('Tallado con medallón central');
  }

  if (/\bgrabado\s+horizontal\b|\blineas\s+horizontales\b/.test(text)) {
    next.carving.rotation = 90;
    changes.push('Grabado en orientación horizontal (90°)');
  } else if (/\bgrabado\s+vertical\b|\blineas\s+verticales\b/.test(text)) {
    next.carving.rotation = 0;
    changes.push('Grabado en orientación vertical (0°)');
  } else if (/\bgrabado\s+(?:en\s+)?diagonal\b/.test(text)) {
    next.carving.rotation = 45;
    changes.push('Grabado inclinado a 45°');
  }

  if (/\bmas\s+relieve\b|\btallado\s+profundo\b|\bgrabado\s+profundo\b/.test(text)) {
    next.carving.depth = 1.0;
    next.carving.patina = 0.72;
    changes.push('Relieve y pátina profundos');
  } else if (/\bgrabado\s+sutil\b|\brelieve\s+suave\b/.test(text)) {
    next.carving.depth = 0.45;
    next.carving.patina = 0.25;
    changes.push('Relieve suave');
  }

  // 5. Doors, Drawers, Glass Doors, Shelves & Asymmetric Layout
  const colsMatch = text.match(/\b([1-4])\s*(?:columnas|modulos|cuerpos)\b/);
  if (colsMatch) {
    next.layout.columns = parseInt(colsMatch[1], 10);
    next.layout.columnWeights = Array.from({ length: next.layout.columns }, () => 1);
    next.layout.modules = resizeModules(next.layout.modules, next.layout.columns, next.layout.rows);
    changes.push(`${next.layout.columns} columnas`);
  }

  const doorsCountMatch = text.match(/\b([234])\s*puertas\b/);
  if (doorsCountMatch) {
    const count = parseInt(doorsCountMatch[1], 10);
    const isGlass = /\b(vidrio|vidriadas|cristal)\b/.test(text);
    next.layout.columns = count;
    next.layout.rows = 1;
    next.layout.columnWeights = Array.from({ length: count }, () => 1);
    next.layout.rowWeights = [1];
    next.layout.modules = buildDefaultModules(count, 1, isGlass ? 'glass_pair' : 'doors_pair');
    changes.push(`${count} puertas${isGlass ? ' vidriadas' : ''}`);
  } else if (/\bpuertas\s+(?:de\s+)?vidrio\b|\bpuertas\s+vidriadas\b/.test(text)) {
    next.layout.modules = next.layout.modules.map((m) => ({
      ...m,
      type: m.col % 2 === 0 ? 'glass_left' : 'glass_right',
      shelves: Math.max(1, m.shelves || 2),
    }));
    changes.push('Puertas vidriadas');
  } else if (/\btodo(?:s)?\s+cajones\b|\bsolo\s+cajones\b/.test(text)) {
    next.layout.rows = Math.max(2, next.layout.rows);
    next.layout.rowWeights = Array.from({ length: next.layout.rows }, () => 1);
    next.layout.modules = buildDefaultModules(next.layout.columns, next.layout.rows, 'drawer');
    changes.push('Configuración completa de cajones');
  } else {
    const drawersCountMatch = text.match(/\b([2-5])\s*cajones\b/);
    if (drawersCountMatch) {
      const n = parseInt(drawersCountMatch[1], 10);
      if (n <= 4 && next.layout.columns === 1) {
        next.layout.rows = n;
        next.layout.rowWeights = Array.from({ length: n }, () => 1);
        next.layout.modules = buildDefaultModules(1, n, 'drawer');
      } else {
        next.layout.rows = Math.min(4, Math.max(2, n <= 3 ? n : 3));
        next.layout.rowWeights = Array.from({ length: next.layout.rows }, () => 1);
        next.layout.modules = buildDefaultModules(next.layout.columns, next.layout.rows, 'drawer');
      }
      changes.push(`${next.layout.rows} filas de cajones`);
    }
  }

  // Asymmetric proportions via prompt
  if (/\bcentro\s+mas\s+ancho\b|\bcolumna\s+central\s+mas\s+ancha\b|\bmodulo\s+central\s+mas\s+ancho\b/.test(text)) {
    if (next.layout.columns === 3) {
      next.layout.columnWeights = [0.75, 1.5, 0.75];
      changes.push('Columna central ancha (25/50/25)');
    } else if (next.layout.columns === 4) {
      next.layout.columnWeights = [0.75, 1.25, 1.25, 0.75];
      changes.push('Columnas centrales anchas');
    }
  } else if (/\basimetric[oa]s?\b/.test(text)) {
    if (next.layout.columns === 2) next.layout.columnWeights = [0.7, 1.3];
    else if (next.layout.columns === 3) next.layout.columnWeights = [0.8, 1.4, 0.8];
    if (next.layout.rows >= 2) {
      next.layout.rowWeights = next.layout.rowWeights.map((_, idx) => (idx === 0 ? 0.65 : 1.15));
    }
    changes.push('Proporciones asimétricas');
  } else if (/\bcajon(?:es)?\s+superior(?:es)?\s+(?:fino|finos|chico|chicos|angosto|bajo)\b/.test(text)) {
    if (next.layout.rows >= 2) {
      next.layout.rowWeights = Array.from({ length: next.layout.rows }, (_, idx) => (idx === 0 ? 0.55 : 1.2));
      changes.push('Fila superior más fina');
    }
  } else if (/\bmodulos\s+iguales\b|\bsimetric[oa]s?\b/.test(text)) {
    next.layout.columnWeights = Array.from({ length: next.layout.columns }, () => 1);
    next.layout.rowWeights = Array.from({ length: next.layout.rows }, () => 1);
    changes.push('Módulos simétricos iguales');
  }

  if (/\bestantes?\s+abiertos?\b|\bnichos?\s+abiertos?\b/.test(text)) {
    // Convert middle column or all modules to open shelves
    const midCol = Math.floor(next.layout.columns / 2);
    next.layout.modules = next.layout.modules.map((m) =>
      m.col === midCol ? { ...m, type: 'open', shelves: Math.max(2, m.shelves) } : m
    );
    changes.push('Módulo central con estantes abiertos');
  }

  const shelvesMatch = text.match(/\b([1-4])\s*estantes?\b/);
  if (shelvesMatch) {
    const sc = parseInt(shelvesMatch[1], 10);
    next.layout.modules = next.layout.modules.map((m) =>
      m.type !== 'drawer' ? { ...m, shelves: sc } : m
    );
    changes.push(`${sc} estantes internos por módulo`);
  }

  // 6. Woods & Contrast Top
  const woodMap = [
    { regex: /\bnogal\b/, id: 'nogal', label: 'Nogal Oscuro' },
    { regex: /\bpetiribi\b/, id: 'petiribi', label: 'Petiribí' },
    { regex: /\broble\b/, id: 'roble', label: 'Roble Claro' },
    { regex: /\bcedro\b/, id: 'cedro', label: 'Cedro Rojizo' },
    { regex: /\bparaiso\b/, id: 'paraiso', label: 'Paraíso' },
    { regex: /\b(ebano|fresno\s+negro|madera\s+negra|negro)\b/, id: 'ebano', label: 'Fresno Negro' },
    { regex: /\b(blanco|crema|laqueado\s+blanco|patinado\s+blanco)\b/, id: 'blanco', label: 'Laqueado Crema' },
    { regex: /\b(verde|salvia)\b/, id: 'salvia', label: 'Verde Salvia' },
  ];

  // Check if user specified a contrast top ("tapa en petiribi", "tapa de roble")
  const topWoodPhrase = text.match(/tapa\s+(?:en|de)\s+([a-z\s]{3,18})/);
  let matchedTopId = null;
  if (topWoodPhrase) {
    for (const w of woodMap) {
      if (w.regex.test(topWoodPhrase[1])) {
        next.topWood = w.id;
        matchedTopId = w.id;
        changes.push(`Tapa en ${w.label}`);
        break;
      }
    }
  }

  // Body wood (excluding the "tapa en ..." segment so it doesn't overwrite body wood)
  const textWithoutTopPhrase = topWoodPhrase ? text.replace(topWoodPhrase[0], '') : text;
  for (const w of woodMap) {
    if (w.regex.test(textWithoutTopPhrase)) {
      next.wood = w.id;
      if (!matchedTopId && !topWoodPhrase) {
        next.topWood = 'same';
      }
      changes.push(`Madera: ${w.label}`);
      break;
    }
  }

  // Sheen
  if (/\bmate\b/.test(text)) {
    next.finishSheen = 'mate';
    changes.push('Acabado mate');
  } else if (/\bbrillante\b|\blustre\b/.test(text)) {
    next.finishSheen = 'brillante';
    changes.push('Acabado semibrillo');
  } else if (/\bsatinado\b/.test(text)) {
    next.finishSheen = 'satinado';
    changes.push('Acabado satinado');
  }

  // 7. Top & Apron style
  if (/\bfaldon\s+onda\b|\bfaldon\s+curvo\b/.test(text)) {
    next.apronStyle = 'onda';
    changes.push('Faldón en onda');
  } else if (/\bsin\s+faldon\b/.test(text)) {
    next.apronStyle = 'ninguno';
    changes.push('Sin faldón');
  }

  if (/\btapa\s+recta\b/.test(text)) {
    next.topProfile = 'recta';
    changes.push('Tapa recta');
  } else if (/\btapa\s+biselada\b/.test(text)) {
    next.topProfile = 'biselada';
    changes.push('Tapa biselada');
  } else if (/\btapa\s+moldurada\b|\bcornisa\b/.test(text)) {
    next.topProfile = 'doble';
    changes.push('Tapa con cornisa doble');
  }

  // 8. Hardware
  if (/\bbronce\b/.test(text)) {
    next.hardwareFinish = 'bronce';
    changes.push('Herrajes en bronce viejo');
  } else if (/\bdorad[oa]s?\b|\boro\b/.test(text)) {
    next.hardwareFinish = 'dorado';
    changes.push('Herrajes dorados');
  } else if (/\bhierro\b|\bherrajes\s+negros\b|\btiradores\s+negros\b/.test(text)) {
    next.hardwareFinish = 'hierro';
    changes.push('Herrajes en hierro negro');
  } else if (/\bniquel\b|\bplatead[oa]s?\b|\bacero\b/.test(text)) {
    next.hardwareFinish = 'niquel';
    changes.push('Herrajes en níquel');
  }

  if (/\bperillas?\b/.test(text)) {
    next.hardwareStyle = 'perilla';
    changes.push('Tiradores tipo perilla');
  } else if (/\basas?\b/.test(text)) {
    next.hardwareStyle = 'asa';
    changes.push('Tiradores tipo asa clásica');
  } else if (/\bmanijas?\b/.test(text)) {
    next.hardwareStyle = 'manija';
    changes.push('Manijas rectas');
  } else if (/\baros?\b/.test(text)) {
    next.hardwareStyle = 'aro';
    changes.push('Tiradores de aro');
  } else if (/\bsin\s+tiradores?\b|\bsin\s+herrajes?\b/.test(text)) {
    next.hardwareStyle = 'ninguno';
    changes.push('Sin tiradores visibles');
  }

  // 9. Interactive Viewer Actions
  if (/\babr(i|ir|e)\b/.test(text)) {
    uiActions.openAmount = 0.85;
    changes.push('Puertas y cajones abiertos');
  } else if (/\bcerr(a|ar|e)\b/.test(text)) {
    uiActions.openAmount = 0;
    changes.push('Puertas y cajones cerrados');
  }

  if (/\bplano\s+tecnico\b|\bblueprint\b|\bcotas\b/.test(text)) {
    uiActions.viewMode = 'technical';
    changes.push('Modo Plano Técnico 3D');
  } else if (/\bvista\s+realista\b|\bfoto\b|\brender\b/.test(text)) {
    uiActions.viewMode = 'realistic';
    changes.push('Modo Vista Realista');
  }

  if (/\bexplotad[oa]\b|\bdespiece\b/.test(text)) {
    uiActions.explodeAmount = 0.7;
    changes.push('Vista explotada activada');
  }

  return {
    nextConfig: next,
    uiActions,
    changes,
    matched: changes.length > 0,
  };
}
