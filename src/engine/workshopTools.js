import { getLayoutMetrics, getTechnicalSpecs, getCarvingById, getLegStyleById } from '../model/furnitureSchema';

/**
 * Dynamic Carpenter's Workshop Guide Engine:
 * Analyzes the exact parametric furniture design and returns:
 *  - powerTools: required electric/stationary machinery + specific bits/blades
 *  - handTools: required hand tools, carving gouges, clamp lengths & angle guides
 *  - designAlerts: structural/ergonomic woodworking checks (shelf sag, hinge stress, leg splay, etc.)
 *  - recommendedJoints: best traditional/modern joinery for this exact piece
 *  - workflowSteps: tailored step-by-step fabrication order
 */
export function analyzeWorkshopPlan(config, pricing = {}) {
  const specs = getTechnicalSpecs(config);
  const layoutM = getLayoutMetrics(config);
  const modules = config.layout.modules || [];

  const hasDrawers = specs.drawerCount > 0;
  const hasSolidDoors = specs.doorCount > 0;
  const hasGlassDoors = specs.glassCount > 0;
  const hasAnyDoors = hasSolidDoors || hasGlassDoors;
  const hasShelves = specs.shelfCount > 0;
  const hasTiltedShelves = modules.some((m) => m.type !== 'drawer' && m.shelves > 0 && Math.abs(m.shelfTilt || 0) > 0);
  const hasLegs = config.legs.count > 0;
  const legStyle = config.legs.style;
  const hasTiltedLegs = hasLegs && (config.legs.tilt || 0) > 0;
  const hasCarving = config.carving.pattern !== 'none';
  const carvingPat = config.carving.pattern;
  const isSolidWoodMode = (pricing.materialMode || 'maciza') !== 'placa';
  const isLacquered = config.wood === 'blanco' || config.wood === 'salvia' || config.finishSheen === 'brillante';

  // Recommended bar clamp opening length (body width + 15 cm margin rounded up to commercial sizes)
  const clampLongCm = Math.ceil((config.width + 15) / 20) * 20;
  const clampDepthCm = Math.ceil((config.depth + 15) / 10) * 10;

  // =========================================================================
  // 1. HERRAMIENTAS ELÉCTRICAS (POWER TOOLS)
  // =========================================================================
  const powerTools = [];

  powerTools.push({
    id: 'table-saw',
    name: 'Sierra de banco / Escuadradora',
    priority: 'esencial',
    reason: `Cortes rectos de laterales, piso, tapa (${specs.totalWidth}×${specs.totalDepth} cm) y divisores internos.`,
    accessories: `Disco de carburo 60–80 dientes (corte fino sin astillado en ${specs.woodName}).`,
  });

  if (isSolidWoodMode || hasLegs) {
    powerTools.push({
      id: 'jointer-planer',
      name: 'Garlopa y cepilladora de banco',
      priority: 'esencial',
      reason: isSolidWoodMode
        ? `Escuadrado y calibrado de tablas macizas a ${config.thickness} cm y bloques de patas.`
        : `Escuadrado de tirantes macizos para las ${config.legs.count} patas.`,
      accessories: 'Cuchillas bien afiladas para evitar repelo en vetas encontradas.',
    });
  }

  // Router / Fresadora with exact bits dictated by the design!
  const routerBits = [];
  if (config.topProfile === 'moldura' || config.topProfile === 'doble') {
    routerBits.push('fresa moldurera / pecho paloma (para el borde de la tapa)');
  } else if (config.topProfile === 'biselada') {
    routerBits.push('fresa biseladora a 45°');
  }
  if (carvingPat === 'straight' || carvingPat === 'herringbone') {
    routerBits.push('fresa media caña o en V con guía paralela (acanalado / espiga)');
  } else if (carvingPat === 'molding') {
    routerBits.push('fresa de moldura clásica para tableros y marcos');
  }
  routerBits.push('fresa recta de 6–9 mm (ranura para encastre del fondo trasero)');
  if (hasGlassDoors) {
    routerBits.push('fresa de rebaje / galce (asiento para vidrios y junquillos)');
  }

  powerTools.push({
    id: 'router',
    name: 'Router / Fresadora de mano (o tupí)',
    priority: config.topProfile !== 'recta' || hasCarving || hasGlassDoors ? 'esencial' : 'recomendada',
    reason: 'Moldurado de tapa, ranura de fondo, rebajes de puertas y canales decorativos.',
    accessories: `Fresas sugeridas: ${routerBits.join('; ')}.`,
  });

  if (hasLegs && legStyle === 'torneada') {
    powerTools.push({
      id: 'wood-lathe',
      name: 'Torno para madera',
      priority: 'esencial',
      reason: `Torneado clásico simétrico de las ${config.legs.count} patas (altura ${config.legs.height} cm).`,
      accessories: 'Gubia de desbaste, formón oblicuo (skew), tronzador y compás calibrador.',
    });
  }

  if ((hasLegs && legStyle === 'cabriole') || config.apronStyle === 'onda' || config.apronStyle === 'arqueado') {
    const reasons = [];
    if (hasLegs && legStyle === 'cabriole') reasons.push(`${config.legs.count} patas cabriolé en doble curva`);
    if (config.apronStyle === 'onda' || config.apronStyle === 'arqueado') reasons.push(`faldón inferior ${config.apronStyle}`);
    powerTools.push({
      id: 'bandsaw',
      name: 'Sierra sinfín (o caladora de precisión)',
      priority: 'esencial',
      reason: `Recorte de perfiles curvos en ${reasons.join(' y ')}.`,
      accessories: 'Hoja angosta de 6–10 mm (6 TPI) para radios cerrados sin quemar la madera.',
    });
  }

  if (hasGlassDoors || config.topProfile === 'doble' || config.legs.count === 0) {
    powerTools.push({
      id: 'miter-saw',
      name: 'Sierra ingletadora telescópica',
      priority: 'recomendada',
      reason: 'Ingletes precisos a 45° para marcos de puertas vidriadas, cornisas o zócalo perimetral.',
      accessories: 'Disco 80 dientes para terminación limpia en juntas a 45°.',
    });
  }

  const hwTech = config.hardwareTech || { doorOverlay: 'overlay', drawerSlideType: 'telescopica', revealMm: 3 };
  const hingeLabel =
    hwTech.doorOverlay === 'inset'
      ? 'bisagra supercodo (embutida)'
      : hwTech.doorOverlay === 'half_overlay'
        ? 'bisagra semicodo (9 mm)'
        : 'bisagra recta (superpuesta)';
  const slideLabel =
    hwTech.drawerSlideType === 'madera'
      ? 'guías de madera (-2 mm/lado)'
      : hwTech.drawerSlideType === 'oculta'
        ? 'correderas ocultas (-10.5 mm/lado)'
        : 'correderas telescópicas (-12.7 mm/lado)';

  const drillBits = ['mecha avellanadora', 'puntas PH2 / Torx'];
  if (hasAnyDoors) drillBits.unshift(`mecha copa Forstner Ø35 mm (${hingeLabel})`);
  if (config.hardwareStyle !== 'ninguno') drillBits.push('mecha madera Ø4–5 mm (tiradores)');
  if (hasShelves) drillBits.push('mecha Ø5 mm + tope de profundidad (soportes de estantes)');

  powerTools.push({
    id: 'drill-driver',
    name: 'Taladro y atornillador inalámbrico',
    priority: 'esencial',
    reason: `Armado de estructura, herrajes con luz de ${hwTech.revealMm} mm${hasDrawers ? ` y ${slideLabel}` : ''}.`,
    accessories: `Accesorios: ${drillBits.join(', ')}.`,
  });

  powerTools.push({
    id: 'sander',
    name: 'Lijadora roto-orbital',
    priority: 'esencial',
    reason: 'Pulido fino de tapa, laterales y frentes previo al lustre.',
    accessories: 'Discos grano 100 → 150 → 220 (y 320 entre manos de sellador/laca).',
  });

  if (isLacquered) {
    powerTools.push({
      id: 'hvlp',
      name: 'Compresor y pistola HVLP',
      priority: 'recomendada',
      reason: `Acabado ${specs.woodName} / ${config.finishSheen} uniforme sin marcas de pincel.`,
      accessories: 'Pico 1.4–1.8 mm para fondo poliuretánico y laca terminación.',
    });
  }

  // =========================================================================
  // 2. HERRAMIENTAS MANUALES Y DE BANCO (HAND TOOLS)
  // =========================================================================
  const handTools = [];

  handTools.push({
    id: 'clamps',
    name: 'Prensas sargento de barra / tubo',
    priority: 'esencial',
    reason: `Encolado de tablero de tapa y armado escuadrado del cuerpo (${config.width}×${config.depth} cm).`,
    spec: `Mínimo 4 prensas de ${clampLongCm} cm + 4 prensas de ${clampDepthCm} cm.`,
  });

  if (hasCarving && (carvingPat === 'floral' || carvingPat === 'medallion' || carvingPat === 'geometric')) {
    handTools.push({
      id: 'carving-gouges',
      name: 'Juego de gubias y formones de talla',
      priority: 'esencial',
      reason: `Tallado manual del motivo "${getCarvingById(carvingPat).name}" en frentes${config.carving.applySides ? ' y laterales' : ''}.`,
      spec:
        carvingPat === 'geometric'
          ? 'Gubia en V (60°), formón biselado 10–16 mm, cuchillo de marcado y mazo de tallista.'
          : 'Gubia en V, gubias media caña (#5 y #8), gubia plana de fondo, mazo de madera y piedra de asentar.',
    });
  } else {
    handTools.push({
      id: 'chisels',
      name: 'Juego de formones de banco (6 a 25 mm)',
      priority: 'esencial',
      reason: 'Limpieza de cajas, rebajes, encastres y ajuste fino de herrajes.',
      spec: 'Afilados a 25°–30° con mazo de madera o goma.',
    });
  }

  if ((hasLegs && legStyle === 'cabriole') || config.apronStyle === 'onda' || config.apronStyle === 'arqueado') {
    handTools.push({
      id: 'spokeshave',
      name: 'Bastren (spokeshave), escofina y rasqueta',
      priority: 'esencial',
      reason: 'Modelado orgánico y suavizado de transiciones en patas cabriolé y curvas del faldón.',
      spec: 'Escofina media caña fina + rasqueta cuello de cisne.',
    });
  }

  handTools.push({
    id: 'squares',
    name: hasTiltedLegs || hasTiltedShelves ? 'Escuadra + Falsa escuadra / Transportador' : 'Escuadra combinada y cinta métrica',
    priority: 'esencial',
    reason:
      hasTiltedLegs || hasTiltedShelves
        ? `Transferencia precisa de ángulos: patas inclinadas a ${config.legs.tilt}°${hasTiltedShelves ? ' y estantes inclinados' : ''}.`
        : 'Control de escuadra en caja, diagonales de armado y trazado de herrajes.',
    spec: 'Regla metálica de 60 cm, escuadra de 30 cm y gramil de marcado.',
  });

  handTools.push({
    id: 'hand-plane',
    name: 'Cepillo manual de acabado (N°4 o Block Plane)',
    priority: 'recomendada',
    reason: 'Matar filos vivos, ajustar luz de puertas/cajones (2 mm) y nivelar juntas de tapa.',
    spec: 'Ideal para ajustar holguras finales sin lijar de más.',
  });

  if (hasGlassDoors) {
    handTools.push({
      id: 'glass-tools',
      name: 'Cortavidrios y clavadora de junquillos (o martillo fino)',
      priority: 'recomendada',
      reason: `Colocación y sellado de vidrios en ${specs.glassCount} puerta${specs.glassCount > 1 ? 's' : ''} vidriada${specs.glassCount > 1 ? 's' : ''}.`,
      spec: 'Incluye burlete/silicona neutra para evitar vibración del vidrio.',
    });
  }

  // =========================================================================
  // 3. ALERTAS TÉCNICAS DE DISEÑO (CARPENTER DESIGN ASSISTANT)
  // =========================================================================
  const designAlerts = [];

  // Alert A: Wide shelf sag risk
  const wideShelfBays = modules.filter(
    (m) => m.type !== 'drawer' && m.shelves > 0 && layoutM.colWidths[m.col] > 76 && config.thickness <= 2.2
  );
  if (wideShelfBays.length > 0) {
    const maxSpan = Math.round(Math.max(...wideShelfBays.map((m) => layoutM.colWidths[m.col])));
    designAlerts.push({
      level: 'warning',
      title: `Posible flecha en estante de ${maxSpan} cm`,
      detail: 'Un estante con luz mayor a 75 cm en espesor fino puede pandear con peso. Sugerencia: subir espesor a 2.4+ cm, agregar listón frontal de refuerzo o dividir en más columnas.',
    });
  }

  // Alert B: Wide hinged door hinge leverage
  const wideDoors = modules.filter(
    (m) => (m.type.startsWith('door_') || m.type.startsWith('glass_')) && layoutM.colWidths[m.col] > 58
  );
  if (wideDoors.length > 0) {
    const maxDoorW = Math.round(Math.max(...wideDoors.map((m) => layoutM.colWidths[m.col])));
    designAlerts.push({
      level: 'warning',
      title: `Puerta ancha (${maxDoorW} cm) exige bisagras reforzadas`,
      detail: 'Por encima de 58 cm de ancho la palanca sobre las bisagras aumenta. Considerá 3 bisagras reforzadas o dividir el vano en dos puertas enfrentadas.',
    });
  }

  // Alert C: Tall & narrow stability check
  if (specs.totalHeight > 135 && config.depth < 44) {
    designAlerts.push({
      level: 'info',
      title: 'Mueble alto: prever fijación anti-vuelco',
      detail: `Con ${specs.totalHeight} cm de altura y ${config.depth} cm de profundidad, incluí escuadras traseras ocultas para fijar a la pared en la instalación.`,
    });
  }

  // Alert D: High leg tilt structural joint
  if (hasLegs && config.legs.tilt >= 13) {
    designAlerts.push({
      level: 'info',
      title: `Inclinación de patas pronunciada (${config.legs.tilt}°)`,
      detail: 'Usá platina metálica inclinada o taco macizo encolado y atornillado con espiga pasante para absorber el empuje lateral.',
    });
  }

  // Alert E: Deep carving thickness check
  if (hasCarving && config.carving.depth >= 0.8 && config.thickness < 2.1) {
    designAlerts.push({
      level: 'info',
      title: 'Espesor justo para tallado profundo',
      detail: `Con espesor de ${config.thickness} cm, un relieve profundo puede debilitar el tablero. Conviene trabajar frentes en 2.2–2.5 cm.`,
    });
  }

  if (designAlerts.length === 0) {
    designAlerts.push({
      level: 'ok',
      title: 'Proporciones y escuadrías equilibradas',
      detail: 'Las luces de estantes, anchos de puertas, espesores y apoyos están dentro de rangos óptimos de carpintería.',
    });
  }

  // =========================================================================
  // 4. ENSAMBLES RECOMENDADOS (JOINERY)
  // =========================================================================
  const recommendedJoints = [
    {
      part: 'Cuerpo y divisores',
      joint: isSolidWoodMode ? 'Espiga flotante / tarugos Ø8 mm + encolado' : 'Tarugos Ø8 mm o sistema Minifix + cola vinílica',
    },
    {
      part: 'Tapa maciza a cuerpo',
      joint: 'Botones de madera o figuras en 8 (permiten el movimiento estacional de la madera)',
    },
    ...(hasLegs
      ? [
          {
            part: `Patas ${getLegStyleById(legStyle).name} + faldón`,
            joint: hasTiltedLegs
              ? 'Platina angular o taco esquinero con espiga inclinada'
              : 'Caja y espiga encolada con taco de refuerzo interior',
          },
        ]
      : []),
    ...(hasDrawers
      ? [
          {
            part: 'Cajas de cajones',
            joint: 'Media madera / lengüeta o cola de milano + fondo ranurado de 6 mm',
          },
        ]
      : []),
    ...(hasGlassDoors
      ? [
          {
            part: 'Marcos de puertas vidriadas',
            joint: 'Caja y espiga o falsa espiga a 45° + junquillo atornillado interior',
          },
        ]
      : []),
  ];

  // =========================================================================
  // 5. ORDEN SUGERIDO DE FABRICACIÓN (WORKFLOW STEPS)
  // =========================================================================
  const workflowSteps = [
    {
      id: 'step-1',
      title: '1. Selección y estabilizado de madera',
      detail: `Verificar humedad (8–12%) en ${specs.woodName}${config.topWood !== 'same' ? ` y ${specs.topWoodName}` : ''}, desbastar y dejar reposar 24–48 hs antes del cepillado final.`,
    },
    {
      id: 'step-2',
      title: '2. Despiece y escuadrado del cuerpo',
      detail: `Cortar laterales, piso, divisores y tapa (${specs.totalWidth}×${specs.totalDepth} cm). Realizar ranura trasera para fondo de 9 mm y moldurar la tapa (${config.topProfile}).`,
    },
    {
      id: 'step-3',
      title: hasLegs ? `3. Fabricación de las ${config.legs.count} patas y faldón` : '3. Armado de zócalo base',
      detail: hasLegs
        ? `Dar forma a las patas (${getLegStyleById(legStyle).name}, H ${config.legs.height} cm${hasTiltedLegs ? `, ángulo ${config.legs.tilt}°` : ''}) y recortar el faldón (${config.apronStyle}).`
        : 'Cortar a 45° el zócalo perimetral, encolar y nivelar la base.',
    },
    {
      id: 'step-4',
      title: hasCarving ? `4. Frentes y tallado (${getCarvingById(carvingPat).name})` : '4. Frentes, cajones y puertas',
      detail: hasCarving
        ? `Armar frentes de cajones/puertas y ejecutar el motivo "${getCarvingById(carvingPat).name}" (escala ${Math.round(config.carving.scale * 100)}%, ángulo ${config.carving.rotation}°) antes del armado final.`
        : `Escuadrar frentes respetando luz perimetral de 2 mm${hasDrawers ? ' y armar cajas internas de cajones' : ''}.`,
    },
    {
      id: 'step-5',
      title: '5. Pre-armado en seco y encolado',
      detail: `Verificar diagonales con prensas de ${clampLongCm} cm, encolar cuerpo + base y fijar tapa con herrajes que permitan dilatación.`,
    },
    {
      id: 'step-6',
      title: '6. Colocación de herrajes y ajuste fino',
      detail: `Instalar ${specs.drawerCount > 0 ? `${specs.drawerCount} pares de correderas, ` : ''}${hasAnyDoors ? 'bisagras cazoleta y regulación de luces, ' : ''}estantes internos y tiradores (${specs.hardwareName}).`,
    },
    {
      id: 'step-7',
      title: '7. Lijado final y lustre artesanal',
      detail: `Desmontar herrajes, lijar hasta grano 220–320${hasCarving ? ' (resaltando pátina en los surcos del tallado)' : ''} y aplicar acabado ${config.finishSheen}.`,
    },
  ];

  return {
    powerTools,
    handTools,
    designAlerts,
    recommendedJoints,
    workflowSteps,
  };
}
