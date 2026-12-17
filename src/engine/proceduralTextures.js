import * as THREE from 'three';
import { getWoodById } from '../model/furnitureSchema';

const woodTextureCache = new Map();
const carvedPanelCache = new Map();
const thumbnailCache = new Map();

/**
 * Deterministic pseudo-random helper so wood grain never flickers on re-render.
 */
function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Draws realistic procedural wood grain onto a 2D canvas context.
 */
function drawWoodGrainToCanvas(ctx, width, height, wood, horizontal = true) {
  const rand = seededRandom(wood.id.split('').reduce((a, c) => a + c.charCodeAt(0) * 31, 17));

  ctx.fillStyle = wood.baseColor;
  ctx.fillRect(0, 0, width, height);

  // Subtle plank tonal variation gradient
  const baseGrad = horizontal
    ? ctx.createLinearGradient(0, 0, 0, height)
    : ctx.createLinearGradient(0, 0, width, 0);
  baseGrad.addColorStop(0, wood.highlightColor);
  baseGrad.addColorStop(0.35, wood.baseColor);
  baseGrad.addColorStop(0.7, wood.highlightColor);
  baseGrad.addColorStop(1, wood.baseColor);
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 1;

  // Fine directional wood fibers & wavy growth rings
  const lineCount = wood.knotIntensity < 0.1 ? 80 : 210;
  for (let i = 0; i < lineCount; i++) {
    const pos = rand() * (horizontal ? height : width);
    const amp = (1.5 + rand() * 5.5) * (wood.knotIntensity < 0.1 ? 0.35 : 1);
    const freq = 0.008 + rand() * 0.015;
    const phase = rand() * Math.PI * 2;
    const isDark = rand() > 0.32;

    ctx.beginPath();
    ctx.strokeStyle = isDark ? wood.grainColor : wood.highlightColor;
    ctx.globalAlpha = (isDark ? 0.14 : 0.1) * (0.4 + wood.knotIntensity * 1.6);
    ctx.lineWidth = 0.6 + rand() * 2.2;

    if (horizontal) {
      for (let x = 0; x <= width; x += 16) {
        const y = pos + Math.sin(x * freq + phase) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    } else {
      for (let y = 0; y <= height; y += 16) {
        const x = pos + Math.sin(y * freq + phase) * amp;
        if (y === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  }

  // Cathedral / organic wood knots for natural timber
  if (wood.knotIntensity > 0.15) {
    const knotCount = 2 + Math.floor(rand() * 2);
    for (let k = 0; k < knotCount; k++) {
      const kx = rand() * width;
      const ky = rand() * height;
      const rx = 28 + rand() * 64;
      const ry = 8 + rand() * 18;
      for (let r = 1; r <= 6; r++) {
        ctx.beginPath();
        ctx.ellipse(
          kx,
          ky,
          horizontal ? rx * (r / 6) : ry * (r / 6),
          horizontal ? ry * (r / 6) : rx * (r / 6),
          0,
          0,
          Math.PI * 2
        );
        ctx.strokeStyle = wood.grainColor;
        ctx.globalAlpha = 0.09 * wood.knotIntensity;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
  }

  // Micro pores
  ctx.fillStyle = wood.grainColor;
  ctx.globalAlpha = wood.knotIntensity < 0.1 ? 0.03 : 0.08;
  for (let p = 0; p < 550; p++) {
    const x = rand() * width;
    const y = rand() * height;
    ctx.fillRect(x, y, horizontal ? 6 + rand() * 14 : 1.1, horizontal ? 1.1 : 6 + rand() * 14);
  }
  ctx.globalAlpha = 1;
}

/**
 * Draws a grayscale heightmap (mid-gray 128 = flat, lighter = raised relief, darker = carved groove)
 * for any carving pattern.
 */
function drawCarvingHeightmap(ctx, size, pattern, scale = 1.0, rotationDeg = 0) {
  ctx.save();
  ctx.fillStyle = '#868686';
  ctx.fillRect(0, 0, size, size);

  if (!pattern || pattern === 'none') {
    ctx.restore();
    return;
  }

  // Apply rotation around center for directional patterns
  ctx.translate(size / 2, size / 2);
  ctx.rotate((rotationDeg * Math.PI) / 180);
  ctx.translate(-size / 2, -size / 2);

  const pad = size * 0.07;
  const inner = size - pad * 2;

  if (pattern === 'straight') {
    // Architectural fluted / reeded wood grooves
    const count = Math.max(6, Math.round(18 * scale));
    const step = size / count;
    for (let i = -count; i < count * 2; i++) {
      const x = i * step;
      const g = ctx.createLinearGradient(x, 0, x + step, 0);
      g.addColorStop(0.0, '#2e2e2e');
      g.addColorStop(0.18, '#b8b8b8');
      g.addColorStop(0.5, '#e8e8e8');
      g.addColorStop(0.82, '#b8b8b8');
      g.addColorStop(1.0, '#2e2e2e');
      ctx.fillStyle = g;
      ctx.fillRect(x, -size * 0.4, step + 0.5, size * 1.8);
    }
  } else if (pattern === 'herringbone') {
    // Crisp carved chevron / espiga grooves
    const spacing = Math.max(16, Math.round(44 / scale));
    ctx.lineCap = 'round';
    for (let y = -size; y < size * 2; y += spacing) {
      // Dark carved channel
      ctx.beginPath();
      ctx.moveTo(-size * 0.4, y + size * 0.45);
      ctx.lineTo(size * 0.5, y);
      ctx.lineTo(size * 1.4, y + size * 0.45);
      ctx.strokeStyle = '#242424';
      ctx.lineWidth = spacing * 0.24;
      ctx.stroke();

      // Raised wood ridge bevel
      ctx.beginPath();
      ctx.moveTo(-size * 0.4, y + size * 0.45 + spacing * 0.35);
      ctx.lineTo(size * 0.5, y + spacing * 0.35);
      ctx.lineTo(size * 1.4, y + size * 0.45 + spacing * 0.35);
      ctx.strokeStyle = '#dedede';
      ctx.lineWidth = spacing * 0.26;
      ctx.stroke();
    }
  } else if (pattern === 'geometric') {
    // Art Deco sunburst, nested stepped diamonds & architectural borders
    // Outer recessed double frame
    ctx.strokeStyle = '#262626';
    ctx.lineWidth = 10;
    ctx.strokeRect(pad, pad, inner, inner);
    ctx.strokeStyle = '#dcdcdc';
    ctx.lineWidth = 5;
    ctx.strokeRect(pad + 12, pad + 12, inner - 24, inner - 24);

    // Radiating sunburst rays from center
    const cx = size / 2;
    const cy = size / 2;
    const rays = Math.max(8, Math.round(16 * scale));
    const maxR = inner * 0.46;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2;
      const x2 = cx + Math.cos(a) * maxR;
      const y2 = cy + Math.sin(a) * maxR;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = '#262626';
      ctx.lineWidth = 7;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a + Math.PI / rays) * maxR * 0.88, cy + Math.sin(a + Math.PI / rays) * maxR * 0.88);
      ctx.strokeStyle = '#e5e5e5';
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    // Concentric stepped Art Deco diamonds
    [0.42, 0.3, 0.17].forEach((ratio, idx) => {
      const d = inner * ratio * Math.min(1.15, Math.max(0.7, scale));
      ctx.beginPath();
      ctx.moveTo(cx, cy - d);
      ctx.lineTo(cx + d, cy);
      ctx.lineTo(cx, cy + d);
      ctx.lineTo(cx - d, cy);
      ctx.closePath();
      ctx.fillStyle = idx === 1 ? '#8b8b8b' : 'transparent';
      if (idx === 1) ctx.fill();
      ctx.strokeStyle = '#1f1f1f';
      ctx.lineWidth = 11;
      ctx.stroke();
      ctx.strokeStyle = '#ededed';
      ctx.lineWidth = 4.5;
      ctx.stroke();
    });

    // Corner triangles
    const cSz = inner * 0.16;
    const corners = [
      [pad + 14, pad + 14, 1, 1],
      [size - pad - 14, pad + 14, -1, 1],
      [pad + 14, size - pad - 14, 1, -1],
      [size - pad - 14, size - pad - 14, -1, -1],
    ];
    corners.forEach(([x, y, sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + cSz * sx, y);
      ctx.lineTo(x, y + cSz * sy);
      ctx.closePath();
      ctx.fillStyle = '#cfcfcf';
      ctx.fill();
      ctx.strokeStyle = '#242424';
      ctx.lineWidth = 6;
      ctx.stroke();
    });
  } else if (pattern === 'molding') {
    // Classical Boiserie panel with recessed bevel & corner floral rosettes
    const drawFrame = (inset, stroke, lw) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.strokeRect(inset, inset, size - inset * 2, size - inset * 2);
    };
    drawFrame(pad, '#242424', 12);
    drawFrame(pad + 10, '#e8e8e8', 8);
    drawFrame(pad + 22, '#3a3a3a', 8);
    drawFrame(pad + 34, '#d8d8d8', 5);
    drawFrame(pad + 56, '#2e2e2e', 6);
    drawFrame(pad + 64, '#e0e0e0', 4);

    // Corner medallions
    const offset = pad + 45;
    const pts = [
      [offset, offset],
      [size - offset, offset],
      [offset, size - offset],
      [size - offset, size - offset],
    ];
    pts.forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px, py, 16 * Math.min(1.2, scale), 0, Math.PI * 2);
      ctx.fillStyle = '#e6e6e6';
      ctx.fill();
      ctx.strokeStyle = '#202020';
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#383838';
      ctx.fill();
    });
  } else if (pattern === 'floral') {
    // Classical Louis XV carved rosette, acanthus scrolls & symmetrical vines
    const cx = size / 2;
    const cy = size / 2;
    const s = Math.min(1.25, Math.max(0.7, scale));

    // Subtle arched carved frame
    ctx.strokeStyle = '#252525';
    ctx.lineWidth = 9;
    ctx.strokeRect(pad, pad, inner, inner);
    ctx.strokeStyle = '#dddddd';
    ctx.lineWidth = 4;
    ctx.strokeRect(pad + 10, pad + 10, inner - 20, inner - 20);

    // Symmetrical acanthus scrollwork in 4 quadrants
    const drawScrollQuadrant = (sx, sy) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sx * s, sy * s);

      // Main sweeping vine S-curve
      ctx.beginPath();
      ctx.moveTo(22, 10);
      ctx.bezierCurveTo(68, -28, 120, -10, 148, -68);
      ctx.bezierCurveTo(168, -108, 128, -155, 86, -138);
      ctx.bezierCurveTo(58, -126, 62, -88, 92, -86);
      ctx.strokeStyle = '#232323';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = '#eaeaea';
      ctx.lineWidth = 7;
      ctx.stroke();

      // Secondary lower flourish
      ctx.beginPath();
      ctx.moveTo(35, 32);
      ctx.bezierCurveTo(75, 58, 132, 34, 152, 84);
      ctx.bezierCurveTo(164, 114, 132, 148, 100, 128);
      ctx.strokeStyle = '#262626';
      ctx.lineWidth = 12;
      ctx.stroke();
      ctx.strokeStyle = '#e0e0e0';
      ctx.lineWidth = 6;
      ctx.stroke();

      // Carved leaves along the stem
      const leaves = [
        [72, -26, -0.5, 24, 10],
        [118, -42, -0.9, 26, 11],
        [136, -98, -1.6, 22, 9],
        [98, 48, 0.4, 24, 10],
        [146, 12, 0.1, 22, 9],
      ];
      leaves.forEach(([lx, ly, ang, rx, ry]) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#e4e4e4';
        ctx.fill();
        ctx.strokeStyle = '#202020';
        ctx.lineWidth = 4.5;
        ctx.stroke();
        // Leaf center vein
        ctx.beginPath();
        ctx.moveTo(-rx * 0.65, 0);
        ctx.lineTo(rx * 0.65, 0);
        ctx.strokeStyle = '#333333';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      });

      ctx.restore();
    };

    drawScrollQuadrant(1, 1);
    drawScrollQuadrant(-1, 1);
    drawScrollQuadrant(1, -1);
    drawScrollQuadrant(-1, -1);

    // Central carved flower rosette
    const petals = 8;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(30 * s, 0, 26 * s, 13 * s, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#efefef';
      ctx.fill();
      ctx.strokeStyle = '#1d1d1d';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 16 * s, 0, Math.PI * 2);
    ctx.fillStyle = '#f5f5f5';
    ctx.fill();
    ctx.strokeStyle = '#1c1c1c';
    ctx.lineWidth = 5;
    ctx.stroke();
  } else if (pattern === 'medallion') {
    // Classical oval central medallion with beaded ring and ribbon frame
    const cx = size / 2;
    const cy = size / 2;
    const rx = inner * 0.33 * Math.min(1.15, Math.max(0.75, scale));
    const ry = inner * 0.25 * Math.min(1.15, Math.max(0.75, scale));

    // Outer recessed panel
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 10;
    ctx.strokeRect(pad, pad, inner, inner);
    ctx.strokeStyle = '#dcdcdc';
    ctx.lineWidth = 5;
    ctx.strokeRect(pad + 12, pad + 12, inner - 24, inner - 24);

    // Carved horizontal ribbon bars flanking medallion
    ctx.beginPath();
    ctx.moveTo(pad + 26, cy);
    ctx.lineTo(cx - rx - 14, cy);
    ctx.moveTo(cx + rx + 14, cy);
    ctx.lineTo(size - pad - 26, cy);
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.strokeStyle = '#e5e5e5';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Raised central oval medallion
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#b4b4b4';
    ctx.fill();
    ctx.strokeStyle = '#1b1b1b';
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.strokeStyle = '#efefef';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Beaded ring around oval
    const beads = 24;
    for (let i = 0; i < beads; i++) {
      const a = (i / beads) * Math.PI * 2;
      const bx = cx + Math.cos(a) * (rx + 15);
      const by = cy + Math.sin(a) * (ry + 15);
      ctx.beginPath();
      ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ebebeb';
      ctx.fill();
      ctx.strokeStyle = '#222222';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Inner starburst inside medallion
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * rx * 0.72, cy + Math.sin(a) * ry * 0.72);
      ctx.strokeStyle = '#2c2c2c';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.25, ry * 0.25, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f2f2f2';
    ctx.fill();
    ctx.strokeStyle = '#1e1e1e';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Returns cached base wood textures (color map + subtle grain bump map).
 */
export function getWoodTextures(woodId, horizontal = true) {
  const key = `${woodId}_${horizontal ? 'h' : 'v'}`;
  if (woodTextureCache.has(key)) return woodTextureCache.get(key);

  const wood = getWoodById(woodId);
  const size = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');
  drawWoodGrainToCanvas(ctx, size, size, wood, horizontal);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;

  // Use same canvas luminance as subtle natural wood grain bump
  const bumpMap = new THREE.CanvasTexture(colorCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  const entry = { map, bumpMap };
  woodTextureCache.set(key, entry);
  return entry;
}

/**
 * Generates a wood panel texture with baked carving groove patina + high-contrast bump map.
 * Cached by composite key so slider drags remain smooth.
 */
export function getCarvedPanelTextures(woodId, carving) {
  const pattern = carving?.pattern || 'none';
  if (pattern === 'none') {
    return getWoodTextures(woodId, true);
  }

  const scale = Number((carving.scale ?? 1).toFixed(2));
  const rotation = Math.round(carving.rotation ?? 0);
  const patina = Number((carving.patina ?? 0.45).toFixed(2));
  const key = `${woodId}_${pattern}_${scale}_${rotation}_${patina}`;

  if (carvedPanelCache.has(key)) {
    return carvedPanelCache.get(key);
  }

  // Keep cache bounded
  if (carvedPanelCache.size > 28) {
    const firstKey = carvedPanelCache.keys().next().value;
    const old = carvedPanelCache.get(firstKey);
    old?.map?.dispose();
    old?.bumpMap?.dispose();
    carvedPanelCache.delete(firstKey);
  }

  const wood = getWoodById(woodId);
  const size = 512;

  // 1. Heightmap canvas
  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hCtx = heightCanvas.getContext('2d');
  drawCarvingHeightmap(hCtx, size, pattern, scale, rotation);

  // 2. Color canvas = wood grain + subtle carved ambient-occlusion patina & highlight bevel
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');
  drawWoodGrainToCanvas(cCtx, size, size, wood, true);

  // Blend heightmap shading onto wood grain so carved grooves visibly catch patina & light
  const hData = hCtx.getImageData(0, 0, size, size).data;
  const cImage = cCtx.getImageData(0, 0, size, size);
  const cData = cImage.data;

  for (let i = 0; i < cData.length; i += 4) {
    const h = hData[i] / 255; // 0 = deep groove, 0.52 = flat, 1 = raised ridge
    const delta = h - 0.52;
    if (delta < 0) {
      // Deep carved groove: darken according to patina
      const darken = 1 + delta * 1.35 * (0.45 + patina * 0.9);
      const f = Math.max(0.22, darken);
      cData[i] = Math.round(cData[i] * f);
      cData[i + 1] = Math.round(cData[i + 1] * f);
      cData[i + 2] = Math.round(cData[i + 2] * f);
    } else if (delta > 0.05) {
      // Raised ridge highlight: slight warm sheen
      const lift = delta * 28 * (0.4 + patina * 0.6);
      cData[i] = Math.min(255, Math.round(cData[i] + lift));
      cData[i + 1] = Math.min(255, Math.round(cData[i + 1] + lift * 0.92));
      cData[i + 2] = Math.min(255, Math.round(cData[i + 2] + lift * 0.8));
    }
  }
  cCtx.putImageData(cImage, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(heightCanvas);
  bumpMap.anisotropy = 4;

  const entry = { map, bumpMap };
  carvedPanelCache.set(key, entry);
  return entry;
}

/**
 * Generates crisp small data-URL preview thumbnails for the Carving selector cards.
 */
export function getCarvingThumbnail(patternId) {
  if (thumbnailCache.has(patternId)) return thumbnailCache.get(patternId);

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (patternId === 'none') {
    const wood = getWoodById('petiribi');
    drawWoodGrainToCanvas(ctx, size, size, wood, true);
  } else {
    // Draw warm wood tone tinted with the carving relief
    const hCanvas = document.createElement('canvas');
    hCanvas.width = size;
    hCanvas.height = size;
    const hCtx = hCanvas.getContext('2d');
    drawCarvingHeightmap(hCtx, size, patternId, 1.0, 0);

    const hData = hCtx.getImageData(0, 0, size, size).data;
    const out = ctx.createImageData(size, size);
    const d = out.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = hData[i] / 255;
      d[i] = Math.round(72 + v * 145);
      d[i + 1] = Math.round(48 + v * 120);
      d[i + 2] = Math.round(28 + v * 92);
      d[i + 3] = 255;
    }
    ctx.putImageData(out, 0, 0);
  }

  const url = canvas.toDataURL('image/png');
  thumbnailCache.set(patternId, url);
  return url;
}
