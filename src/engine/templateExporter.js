/**
 * Real-Scale 1:1 Tiled A4 Printable Templates for Curved Carpentry Profiles:
 *  - Cabriole / Turned Leg Silhouette (1:1)
 *  - Wavy Louis XV / Arched Apron Silhouette (1:1, with half-symmetric paper-saving mode!)
 *
 * Prints at exact 1:1 physical scale on A4 portrait sheets (21.0 x 29.7 cm)
 * with 1.0 cm printable margins (19.0 x 27.7 cm tile area), registration crosshairs,
 * and a 5.0 x 5.0 cm calibration verification square.
 */

const DPI = 150;
const PX_PER_CM = DPI / 2.54; // 59.0551 px/cm
const A4_W_CM = 21.0;
const A4_H_CM = 29.7;
const MARGIN_CM = 1.0;
const TILE_W_CM = A4_W_CM - MARGIN_CM * 2; // 19.0 cm
const TILE_H_CM = A4_H_CM - MARGIN_CM * 2; // 27.7 cm

/**
 * Draws the exact 1:1 silhouette of the selected leg onto a context in centimeter coordinates
 * where origin (0,0) is top-left of the bounding box (widthCm x heightCm).
 */
function drawLegProfileCm(ctx, config) {
  const H = config.legs.height; // cm
  const T = config.legs.thickness; // cm
  const style = config.legs.style;
  const r = T / 2;

  // Extra width allowance for cabriole S-curve sweep
  const boxW = style === 'cabriole' ? T * 1.9 : T * 1.35;
  const cx = boxW / 2;

  ctx.save();
  // Bounding cutting block dashed rectangle
  ctx.setLineDash([0.3, 0.25]);
  ctx.strokeStyle = '#9e7438';
  ctx.lineWidth = 0.04;
  ctx.strokeRect(0, 0, boxW, H);

  // Center axis line
  ctx.beginPath();
  ctx.moveTo(cx, -0.5);
  ctx.lineTo(cx, H + 0.5);
  ctx.stroke();
  ctx.setLineDash([]);

  // Profile outline matching buildFurniture3D.js exact mathematical curve!
  const leftPts = [];
  const rightPts = [];
  const steps = 60;

  for (let i = 0; i <= steps; i++) {
    const t = 1 - i / steps; // 1 = top (y=0), 0 = floor (y=H)
    const y = (1 - t) * H;
    let rad = r;
    let shiftX = 0;

    if (style === 'cabriole') {
      if (t < 0.08) {
        rad = r * (0.58 + Math.sin((t / 0.08) * Math.PI) * 0.22);
      } else if (t < 0.35) {
        const k = (t - 0.08) / 0.27;
        rad = r * (0.48 + k * 0.14);
      } else if (t < 0.78) {
        const k = (t - 0.35) / 0.43;
        rad = r * (0.62 + Math.sin(k * Math.PI) * 0.52 + k * 0.22);
      } else {
        const k = (t - 0.78) / 0.22;
        rad = r * (0.84 + k * 0.28);
      }
      shiftX = Math.sin(t * Math.PI * 1.75 - 0.25) * r * 0.72 * Math.sin(t * Math.PI);
    } else if (style === 'torneada') {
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
      ];
      // Linear interpolate profile table
      for (let j = 0; j < profile.length - 1; j++) {
        const [t0, m0] = profile[j];
        const [t1, m1] = profile[j + 1];
        if (t >= t0 && t <= t1) {
          const frac = (t - t0) / Math.max(0.0001, t1 - t0);
          rad = r * (m0 + (m1 - m0) * frac);
          break;
        }
      }
    } else if (style === 'conica' || style === 'acanalada') {
      rad = r * (0.48 + t * 0.46);
    } else {
      rad = r;
    }

    leftPts.push([cx + shiftX - rad, y]);
    rightPts.push([cx + shiftX + rad, y]);
  }

  ctx.fillStyle = 'rgba(78, 52, 36, 0.08)';
  ctx.strokeStyle = '#1c1814';
  ctx.lineWidth = 0.08;
  ctx.beginPath();
  ctx.moveTo(leftPts[0][0], leftPts[0][1]);
  leftPts.forEach(([x, y]) => ctx.lineTo(x, y));
  for (let i = rightPts.length - 1; i >= 0; i--) {
    ctx.lineTo(rightPts[i][0], rightPts[i][1]);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Floor & top reference ticks
  ctx.fillStyle = '#221c16';
  ctx.font = 'bold 0.42px monospace';
  ctx.fillText(`ALTO PATA: ${H} cm · GROSOR: ${T} cm · ESTILO: ${style.toUpperCase()}`, 0, -0.65);

  ctx.restore();
  return { totalW: boxW, totalH: H };
}

/**
 * Draws the exact 1:1 silhouette of the lower front apron (Faldón) in cm.
 * When halfSymmetric is true, draws the right half (0..W/2) with an explicit symmetry fold line
 * so the carpenter prints half the A4 pages and mirrors the curve cleanly on the timber!
 */
function drawApronProfileCm(ctx, config, halfSymmetric = true) {
  const fullW = Math.max(30, config.width - config.thickness * 0.5);
  const apronH = Math.min((config.legs.count === 0 ? 8 : config.legs.height) * 0.38, 7.5);
  const style = config.apronStyle === 'ninguno' ? 'onda' : config.apronStyle;

  const drawW = halfSymmetric ? fullW / 2 : fullW;
  const hw = fullW / 2;

  ctx.save();
  // Translate so local x=0 is left edge of the printed template
  const originX = halfSymmetric ? 0 : hw;

  ctx.fillStyle = 'rgba(78, 52, 36, 0.08)';
  ctx.strokeStyle = '#1c1814';
  ctx.lineWidth = 0.08;

  ctx.beginPath();
  if (halfSymmetric) {
    // Draw from center (x=0) to right end (x=hw); y=0 is top edge under carcass, y=apronH is bottom edge
    ctx.moveTo(0, 0);
    ctx.lineTo(hw, 0);
    ctx.lineTo(hw, apronH);
    if (style === 'recto') {
      ctx.lineTo(0, apronH);
    } else if (style === 'arqueado') {
      // Half of symmetric quadratic curve from (hw, apronH) to (-hw, apronH) with peak at (0, apronH*(1-0.58))
      // Midpoint at t=0.5 of full curve is (0, apronH * (1 - 0.29))? Wait: in Three.js y=0 is bottom, y=apronH is top.
      // Invert Y: yCanvas = apronH - yShape
      const steps = 40;
      for (let i = 1; i <= steps; i++) {
        const u = i / steps; // 0 at right edge (t=0 of full curve), 1 at center (t=0.5)
        const t = u * 0.5;
        // Quadratic Bezier P0=(hw,0), P1=(0, apronH*0.58), P2=(-hw,0)
        const x = (1 - t) * (1 - t) * hw + 2 * (1 - t) * t * 0 + t * t * -hw;
        const yShape = 2 * (1 - t) * t * (apronH * 0.58);
        ctx.lineTo(x, apronH - yShape);
      }
    } else {
      // 'onda' (Louis XV wave matching buildFurniture3D.js exact Bezier control points!)
      // From right edge (hw, 0) to (hw*0.16, apronH*0.42), then quadratic to center (0, apronH*0.06)
      ctx.bezierCurveTo(
        hw * 0.65,
        apronH - apronH * 0.08,
        hw * 0.45,
        apronH - apronH * 0.65,
        hw * 0.16,
        apronH - apronH * 0.42
      );
      // Half of quadratic from (hw*0.16, 0.42) through control (0, 0.06) to (-hw*0.16, 0.42): midpoint at x=0 is yShape = 0.24
      ctx.quadraticCurveTo(hw * 0.08, apronH - apronH * 0.24, 0, apronH - apronH * 0.24);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bold dashed Symmetry Axis at x=0
    ctx.setLineDash([0.35, 0.25]);
    ctx.strokeStyle = '#9e3d33';
    ctx.lineWidth = 0.08;
    ctx.beginPath();
    ctx.moveTo(0, -0.8);
    ctx.lineTo(0, apronH + 0.8);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#9e3d33';
    ctx.font = 'bold 0.4px monospace';
    ctx.fillText('EJE DE SIMETRÍA (ESPEJAR PARA LADO IZQUIERDO)', 0.25, -0.45);
  } else {
    ctx.translate(originX, 0);
    ctx.moveTo(-hw, 0);
    ctx.lineTo(hw, 0);
    ctx.lineTo(hw, apronH);
    if (style === 'recto') {
      ctx.lineTo(-hw, apronH);
    } else if (style === 'arqueado') {
      ctx.quadraticCurveTo(0, apronH - apronH * 0.58, -hw, apronH);
    } else {
      ctx.bezierCurveTo(
        hw * 0.65,
        apronH - apronH * 0.08,
        hw * 0.45,
        apronH - apronH * 0.65,
        hw * 0.16,
        apronH - apronH * 0.42
      );
      ctx.quadraticCurveTo(0, apronH - apronH * 0.06, -hw * 0.16, apronH - apronH * 0.42);
      ctx.bezierCurveTo(
        -hw * 0.45,
        apronH - apronH * 0.65,
        -hw * 0.65,
        apronH - apronH * 0.08,
        -hw,
        apronH
      );
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
  return { totalW: drawW, totalH: apronH, fullW };
}

/**
 * Generates an array of exact A4 portrait data URLs (1:1 real scale) for either
 * 'leg' (pata cabriolé/torneada) or 'apron' (faldón curvo).
 */
export function generate1to1TemplatePages(config, meta, templateType = 'leg', { halfSymmetric = true } = {}) {
  // Determine physical bounding box in cm
  let physW = 12;
  let physH = 22;
  let title = '';

  if (templateType === 'leg') {
    const style = config.legs.style;
    physW = (style === 'cabriole' ? config.legs.thickness * 1.9 : config.legs.thickness * 1.35) + 2.5;
    physH = config.legs.height + 3.0;
    title = `PLANTILLA 1:1 — PATA ${style.toUpperCase()} (${config.legs.height} × ${config.legs.thickness} cm)`;
  } else {
    const fullW = Math.max(30, config.width - config.thickness * 0.5);
    const apronH = Math.min((config.legs.count === 0 ? 8 : config.legs.height) * 0.38, 7.5);
    physW = (halfSymmetric ? fullW / 2 : fullW) + 2.5;
    physH = apronH + 3.5;
    title = `PLANTILLA 1:1 — FALDÓN ${config.apronStyle.toUpperCase()} (${halfSymmetric ? 'MEDIA SIMÉTRICA · ' : ''}LARGO TOTAL ${Math.round(fullW * 10) / 10} cm)`;
  }

  // Reserve 4.2 cm at top of row 0 for header + 5x5 cm calibration square on page 1
  const headerReserveCm = 6.2;
  const cols = Math.max(1, Math.ceil(physW / TILE_W_CM));
  const rows = Math.max(1, Math.ceil((physH + headerReserveCm) / TILE_H_CM));

  const pages = [];
  const totalPages = cols * rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const pageNum = r * cols + c + 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(A4_W_CM * PX_PER_CM);
      canvas.height = Math.round(A4_H_CM * PX_PER_CM);
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Printable tile frame (exact 19.0 x 27.7 cm)
      const mx = MARGIN_CM * PX_PER_CM;
      const my = MARGIN_CM * PX_PER_CM;
      const tw = TILE_W_CM * PX_PER_CM;
      const th = TILE_H_CM * PX_PER_CM;

      ctx.strokeStyle = 'rgba(34,28,22,0.28)';
      ctx.setLineDash([10, 8]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(mx, my, tw, th);
      ctx.setLineDash([]);

      // Alignment corner crosshairs for taping sheets together
      const drawCrosshair = (cx, cy) => {
        ctx.strokeStyle = '#1c1814';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - 14, cy);
        ctx.lineTo(cx + 14, cy);
        ctx.moveTo(cx, cy - 14);
        ctx.lineTo(cx, cy + 14);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.stroke();
      };
      drawCrosshair(mx, my);
      drawCrosshair(mx + tw, my);
      drawCrosshair(mx, my + th);
      drawCrosshair(mx + tw, my + th);

      // Page Header
      ctx.fillStyle = '#4e3424';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(
        `${(meta.workshopName || 'Atelier Demeter').toUpperCase()}  ·  HOJA ${pageNum}/${totalPages} (FILA ${r + 1}, COL ${c + 1})`,
        mx + 18,
        my + 34
      );
      ctx.fillStyle = '#221c16';
      ctx.font = 'bold 17px monospace';
      ctx.fillText(title, mx + 18, my + 60);
      ctx.fillStyle = '#6c5f52';
      ctx.font = '14px sans-serif';
      ctx.fillText('IMPRIMIR AL 100% (ESCALA REAL — SIN AJUSTAR A PÁGINA). VERIFICAR CUADRADO DE 5 × 5 cm.', mx + 18, my + 84);

      // Exact 5.0 x 5.0 cm printer calibration square on Page 1
      if (pageNum === 1) {
        const calX = mx + tw - 5.4 * PX_PER_CM;
        const calY = my + 0.55 * PX_PER_CM;
        const calSz = 5.0 * PX_PER_CM;
        ctx.strokeStyle = '#1c1814';
        ctx.lineWidth = 2;
        ctx.strokeRect(calX, calY, calSz, calSz);
        ctx.fillStyle = '#221c16';
        ctx.font = 'bold 15px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('CONTROL ESCALA', calX + calSz / 2, calY + calSz / 2 - 8);
        ctx.fillText('5,0 × 5,0 cm', calX + calSz / 2, calY + calSz / 2 + 16);
        ctx.textAlign = 'left';
      }

      // Clip to printable tile and draw real 1:1 cm profile shifted by tile offset
      ctx.save();
      ctx.beginPath();
      ctx.rect(mx, my, tw, th);
      ctx.clip();

      // Convert context into real centimeter units!
      ctx.translate(mx, my);
      ctx.scale(PX_PER_CM, PX_PER_CM);

      // Shift by current tile origin + initial padding
      const originOffsetX = 1.2 - c * TILE_W_CM;
      const originOffsetY = headerReserveCm - r * TILE_H_CM;
      ctx.translate(originOffsetX, originOffsetY);

      // Subtle 1 cm architectural background grid inside template area
      ctx.strokeStyle = 'rgba(34,28,22,0.08)';
      ctx.lineWidth = 0.02;
      for (let gx = 0; gx <= Math.ceil(physW) + 2; gx += 1) {
        ctx.beginPath();
        ctx.moveTo(gx, -1);
        ctx.lineTo(gx, physH + 1);
        ctx.stroke();
      }
      for (let gy = 0; gy <= Math.ceil(physH) + 1; gy += 1) {
        ctx.beginPath();
        ctx.moveTo(-1, gy);
        ctx.lineTo(physW + 1, gy);
        ctx.stroke();
      }

      if (templateType === 'leg') {
        drawLegProfileCm(ctx, config);
      } else {
        drawApronProfileCm(ctx, config, halfSymmetric);
      }

      ctx.restore();

      pages.push({
        pageNum,
        row: r + 1,
        col: c + 1,
        dataUrl: canvas.toDataURL('image/png'),
      });
    }
  }

  return { pages, cols, rows, title };
}

/**
 * Opens a clean multi-page A4 100%-scale print window for 1:1 templates.
 */
export function print1to1TemplatePDF(config, meta, templateType = 'leg', options = {}) {
  const { pages, title } = generate1to1TemplatePages(config, meta, templateType, options);
  const win = window.open('', '_blank');
  if (!win) {
    // Download first page as fallback if popup blocked
    const a = document.createElement('a');
    a.href = pages[0].dataUrl;
    a.download = `plantilla-1a1-${templateType}.png`;
    a.click();
    return { printed: false, pageCount: pages.length };
  }

  const imgsHtml = pages
    .map(
      (p) => `
      <div class="sheet">
        <img src="${p.dataUrl}" alt="Hoja ${p.pageNum}" />
      </div>`
    )
    .join('');

  win.document.write(`<!doctype html>
  <html lang="es">
    <head>
      <title>${title}</title>
      <style>
        @page { size: A4 portrait; margin: 0; }
        * { box-sizing: border-box; }
        body { margin: 0; background: #eee; font-family: sans-serif; }
        .sheet {
          width: 210mm;
          height: 297mm;
          margin: 0 auto;
          background: #fff;
          page-break-after: always;
          overflow: hidden;
        }
        .sheet:last-child { page-break-after: auto; }
        img { width: 210mm; height: 297mm; display: block; }
        @media print {
          body { background: #fff; }
        }
      </style>
    </head>
    <body>
      ${imgsHtml}
      <script>window.onload = () => setTimeout(() => window.print(), 250);</script>
    </body>
  </html>`);
  win.document.close();
  return { printed: true, pageCount: pages.length };
}
