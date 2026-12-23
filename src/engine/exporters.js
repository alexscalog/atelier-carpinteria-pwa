import * as THREE from 'three';
import { buildFurniture3D } from './buildFurniture3D';
import { getTechnicalSpecs, getWoodById, getLayoutMetrics } from '../model/furnitureSchema';
import { calculateWoodAndQuote, formatMoney } from './woodCalculator';
import { analyzeWorkshopPlan } from './workshopTools';
import { optimizeBoardCuts } from './cutOptimizer';

/**
 * Draws the minimalist Greek line-art bust of Goddess Demeter medallion onto a 2D export canvas.
 */
function drawDemeterEmblem(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  const scale = size / 64;
  ctx.scale(scale, scale);

  // Dark walnut circular medallion
  ctx.fillStyle = '#4e3424';
  ctx.beginPath();
  ctx.arc(32, 32, 31, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(217, 188, 134, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(32, 32, 28.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Wheat crown (espigas)
  ctx.strokeStyle = '#d9bc86';
  ctx.lineWidth = 1.5;
  [
    'M23 19 C26 12.5, 34 10.5, 42 13.5',
    'M27.5 14.2 L25.2 10.2',
    'M32.5 12.4 L31.6 8.2',
    'M37.5 12.6 L38.4 8.6',
    'M41.8 14.3 L45.2 11.4',
    'M18 55.2 L46 55.2',
  ].forEach((d) => ctx.stroke(new Path2D(d)));

  // Classical Demeter bust profile & draped chiton
  ctx.strokeStyle = '#f7f3eb';
  ctx.lineWidth = 1.75;
  [
    'M23.5 19.5 C22.5 22, 22.3 24, 21.8 25.5 L19.2 30.8 C18.8 31.6, 19.3 32.3, 20.5 32.4 L21.7 32.5 C21.1 33.8, 21.3 34.8, 22.4 35.1 C21.8 36.1, 22.2 37.3, 23.6 37.6 C25.2 37.9, 26.8 37.6, 28.2 36.8',
    'M23.2 26.8 C24.6 26.3, 26.1 26.5, 27.1 27.2',
    'M24.2 28.6 C25.1 29.1, 26.1 29.0, 26.8 28.5',
    'M24 19.5 C29 17.2, 36.5 17.4, 41 21.5 C44.2 24.5, 44.8 29.5, 43 33.5',
    'M27.5 22.2 C31.5 21.2, 36 22.2, 39.2 25.4',
    'M30.5 26.2 C33.8 26.2, 36.8 27.5, 38.8 30.2',
    'M43 26.5 C46.8 26.8, 48.2 30.5, 46.2 33.8 C44.5 36.4, 40.8 36.5, 39.2 34.4',
    'M27.8 37.4 C27.8 41.2, 26.8 44, 24.2 46.2',
    'M37.4 34.8 C36.6 39.2, 37.5 43.2, 41.2 46',
    'M16.5 52.8 C18.2 48.2, 21.2 46.6, 24.2 46.2 C28.2 49.4, 34.4 49.6, 41.2 46 C44.4 47.0, 46.8 49.2, 48.2 52.8',
    'M23.5 48.2 C27.5 51.6, 33.8 52.0, 39.8 48.6',
  ].forEach((d) => ctx.stroke(new Path2D(d)));

  ctx.restore();
}

/**
 * Triggers a browser download for a data URL or Blob URL.
 */
function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function slugify(str) {
  return (str || 'mueble')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Renders an offscreen Three.js snapshot of the furniture from an exact camera angle,
 * either in 'realistic' studio lighting or 'technical' 3D CAD blueprint style.
 */
function renderOffscreenView(
  config,
  { width = 1200, height = 900, mode = 'realistic', cameraPreset = '3/4', openAmount = 0, explodeAmount = 0 }
) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
    alpha: false,
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = mode === 'realistic';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = mode === 'realistic' ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  renderer.toneMappingExposure = mode === 'realistic' ? 1.08 : 1.0;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(mode === 'realistic' ? 0xf2ede4 : 0xffffff);

  const furniture = buildFurniture3D(config, {
    mode,
    selectedPart: null,
    openAmount,
    explodeAmount,
  });
  scene.add(furniture);

  const box = new THREE.Box3().setFromObject(furniture);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z, 0.8);

  if (mode === 'realistic') {
    const hemi = new THREE.HemisphereLight(0xfffaf2, 0xd8cec0, 1.05);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff7ea, 1.85);
    key.position.set(2.8, 3.8, 3.2);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    const d = maxDim * 1.8;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xeef3fa, 0.65);
    fill.position.set(-2.6, 2.0, 1.8);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(0xffe8c8, 0.55);
    rim.position.set(0.4, 2.2, -3.2);
    scene.add(rim);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 12),
      new THREE.ShadowMaterial({ opacity: 0.16 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);
  } else {
    const amb = new THREE.AmbientLight(0xffffff, 1.5);
    scene.add(amb);
    const dir = new THREE.DirectionalLight(0xffffff, 0.55);
    dir.position.set(3, 5, 4);
    scene.add(dir);
  }

  let camera;
  if (mode === 'technical' || cameraPreset === 'isometric') {
    const aspect = width / height;
    const frustumH = maxDim * 1.38;
    camera = new THREE.OrthographicCamera(
      (-frustumH * aspect) / 2,
      (frustumH * aspect) / 2,
      frustumH / 2,
      -frustumH / 2,
      0.05,
      30
    );
    const dist = maxDim * 2.4;
    camera.position.set(center.x + dist * 0.78, center.y + dist * 0.58, center.z + dist * 0.85);
    camera.lookAt(center);
  } else {
    camera = new THREE.PerspectiveCamera(32, width / height, 0.05, 30);
    const dist = maxDim * 2.15;
    if (cameraPreset === 'front') {
      camera.position.set(center.x, center.y + 0.04, center.z + dist * 1.05);
      camera.lookAt(center);
    } else if (cameraPreset === 'detail') {
      camera.position.set(center.x + dist * 0.28, center.y + size.y * 0.08, center.z + dist * 0.62);
      camera.lookAt(new THREE.Vector3(center.x, center.y + size.y * 0.02, center.z + size.z * 0.35));
    } else if (cameraPreset === 'open') {
      camera.position.set(center.x - dist * 0.55, center.y + dist * 0.32, center.z + dist * 0.92);
      camera.lookAt(center);
    } else {
      camera.position.set(center.x + dist * 0.65, center.y + dist * 0.3, center.z + dist * 0.88);
      camera.lookAt(center);
    }
  }

  renderer.render(scene, camera);
  const dataUrl = renderer.domElement.toDataURL('image/png');

  scene.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
  renderer.dispose();

  return dataUrl;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function openPrintWindow(dataUrl, title, orientation = 'landscape', fallbackFilename = 'documento.png') {
  const win = window.open('', '_blank');
  if (!win) {
    downloadDataUrl(dataUrl, fallbackFilename);
    return false;
  }
  win.document.write(`<!doctype html>
  <html lang="es">
    <head>
      <title>${title}</title>
      <style>
        @page { size: A4 ${orientation}; margin: 6mm; }
        body { margin: 0; display: flex; align-items: center; justify-content: center; background: #fff; }
        img { width: 100%; height: auto; max-height: 100vh; object-fit: contain; }
      </style>
    </head>
    <body>
      <img src="${dataUrl}" onload="setTimeout(() => window.print(), 220)" />
    </body>
  </html>`);
  win.document.close();
  return true;
}

/**
 * EXPORT 1A: Single HD Realistic Studio Render with Workshop Caption Bar
 */
export async function exportRealisticSingleView(config, meta, { openAmount = 0 } = {}) {
  const renderUrl = renderOffscreenView(config, {
    width: 1920,
    height: 1280,
    mode: 'realistic',
    cameraPreset: '3/4',
    openAmount,
  });

  const img = await loadImage(renderUrl);
  const specs = getTechnicalSpecs(config);

  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 1400;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f2ede4';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);

  ctx.fillStyle = '#fcfaf6';
  ctx.fillRect(0, 1280, canvas.width, 120);
  ctx.strokeStyle = 'rgba(34, 28, 22, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 1280);
  ctx.lineTo(canvas.width, 1280);
  ctx.stroke();

  ctx.fillStyle = '#221c16';
  ctx.font = '700 36px Georgia, serif';
  ctx.fillText(config.name || 'Mueble de Estilo', 52, 1335);

  ctx.fillStyle = '#6c5f52';
  ctx.font = '500 20px sans-serif';
  ctx.fillText(
    `${meta.workshopName || 'Atelier Demeter'}  ·  Cliente: ${meta.clientName || '—'}  ·  ${specs.woodName}  ·  Grabado: ${specs.carvingName}`,
    52,
    1372
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#5c3a21';
  ctx.font = '600 24px monospace';
  ctx.fillText(`${specs.totalWidth} × ${specs.totalHeight} × ${specs.totalDepth} cm`, canvas.width - 52, 1344);
  ctx.fillStyle = '#847667';
  ctx.font = '500 17px sans-serif';
  ctx.fillText('Ancho × Alto × Profundidad', canvas.width - 52, 1372);

  downloadDataUrl(canvas.toDataURL('image/png'), `${slugify(config.name)}-vista-realista.png`);
}

/**
 * EXPORT 1B: 4-View Realistic Client Presentation Board (2400×1700 PNG)
 */
export async function exportRealisticPresentationBoard(config, meta) {
  const specs = getTechnicalSpecs(config);
  const wood = getWoodById(config.wood);
  const topWood = config.topWood === 'same' ? wood : getWoodById(config.topWood);

  const [img34, imgFront, imgDetail, imgOpen] = await Promise.all([
    loadImage(renderOffscreenView(config, { width: 1120, height: 680, mode: 'realistic', cameraPreset: '3/4', openAmount: 0 })),
    loadImage(renderOffscreenView(config, { width: 1120, height: 680, mode: 'realistic', cameraPreset: 'front', openAmount: 0 })),
    loadImage(renderOffscreenView(config, { width: 1120, height: 680, mode: 'realistic', cameraPreset: 'detail', openAmount: 0 })),
    loadImage(renderOffscreenView(config, { width: 1120, height: 680, mode: 'realistic', cameraPreset: 'open', openAmount: 0.85 })),
  ]);

  const W = 2400;
  const H = 1700;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f7f4ee';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#221c16';
  ctx.font = '700 48px Georgia, serif';
  ctx.fillText(config.name || 'Propuesta de Diseño', 70, 92);

  ctx.fillStyle = '#736557';
  ctx.font = '500 22px sans-serif';
  ctx.fillText(
    `${meta.workshopName || 'Atelier Demeter'}  ·  Propuesta para ${meta.clientName || 'Cliente'}  ·  ${new Date().toLocaleDateString('es-AR')}`,
    70,
    130
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#5c3a21';
  ctx.font = '700 28px monospace';
  ctx.fillText(`${specs.totalWidth} × ${specs.totalHeight} × ${specs.totalDepth} cm`, W - 70, 92);
  ctx.fillStyle = '#847667';
  ctx.font = '500 18px sans-serif';
  ctx.fillText('Ancho × Alto Total × Profundidad', W - 70, 126);
  ctx.textAlign = 'left';

  ctx.strokeStyle = 'rgba(34,28,22,0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(70, 158);
  ctx.lineTo(W - 70, 158);
  ctx.stroke();

  const cards = [
    { img: img34, title: '01 · PERSPECTIVA PRINCIPAL 3/4', x: 70, y: 186 },
    { img: imgFront, title: '02 · VISTA FRONTAL', x: 1210, y: 186 },
    { img: imgDetail, title: '03 · DETALLE DE TALLADO Y HERRAJES', x: 70, y: 894 },
    { img: imgOpen, title: '04 · INTERIOR, CAJONES Y ESTANTES', x: 1210, y: 894 },
  ];

  cards.forEach((c) => {
    ctx.drawImage(c.img, c.x, c.y, 1120, 680);
    ctx.strokeStyle = 'rgba(34,28,22,0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x, c.y, 1120, 680);

    ctx.fillStyle = 'rgba(252, 250, 246, 0.92)';
    ctx.fillRect(c.x + 18, c.y + 18, 410, 38);
    ctx.fillStyle = '#221c16';
    ctx.font = '600 17px monospace';
    ctx.fillText(c.title, c.x + 32, c.y + 43);
  });

  const fy = 1612;
  ctx.fillStyle = wood.baseColor;
  ctx.beginPath();
  ctx.arc(92, fy + 16, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#221c16';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = topWood.baseColor;
  ctx.beginPath();
  ctx.arc(136, fy + 16, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#221c16';
  ctx.font = '600 20px sans-serif';
  ctx.fillText(
    `Madera: ${specs.woodName}${config.topWood !== 'same' ? ` / Tapa: ${specs.topWoodName}` : ''}   ·   Patas: ${config.legs.count === 0 ? 'Zócalo' : `${config.legs.count} (${specs.legStyleName})`}   ·   Grabado: ${specs.carvingName}   ·   Herrajes: ${specs.hardwareName}`,
    176,
    fy + 23
  );

  downloadDataUrl(canvas.toDataURL('image/png'), `${slugify(config.name)}-presentacion-cliente.png`);
}

function drawDimensionLine(ctx, x1, y1, x2, y2, label, offset = 26, vertical = false) {
  ctx.save();
  ctx.strokeStyle = '#5c3a21';
  ctx.fillStyle = '#5c3a21';
  ctx.lineWidth = 1.8;

  if (!vertical) {
    const dy = y1 + offset;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1, dy + Math.sign(offset) * 8);
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2, dy + Math.sign(offset) * 8);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x1, dy);
    ctx.lineTo(x2, dy);
    ctx.stroke();

    [x1, x2].forEach((tx) => {
      ctx.beginPath();
      ctx.moveTo(tx - 6, dy + 6);
      ctx.lineTo(tx + 6, dy - 6);
      ctx.stroke();
    });

    const midX = (x1 + x2) / 2;
    ctx.font = '600 18px monospace';
    const tw = ctx.measureText(label).width + 14;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(midX - tw / 2, dy - 12, tw, 24);
    ctx.fillStyle = '#221c16';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, midX, dy);
  } else {
    const dx = x1 + offset;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(dx + Math.sign(offset) * 8, y1);
    ctx.moveTo(x2, y2);
    ctx.lineTo(dx + Math.sign(offset) * 8, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(dx, y1);
    ctx.lineTo(dx, y2);
    ctx.stroke();

    [y1, y2].forEach((ty) => {
      ctx.beginPath();
      ctx.moveTo(dx - 6, ty + 6);
      ctx.lineTo(dx + 6, ty - 6);
      ctx.stroke();
    });

    const midY = (y1 + y2) / 2;
    ctx.save();
    ctx.translate(dx, midY);
    ctx.rotate(-Math.PI / 2);
    ctx.font = '600 18px monospace';
    const tw = ctx.measureText(label).width + 14;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-tw / 2, -12, tw, 24);
    ctx.fillStyle = '#221c16';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Draws accurate 2D Orthogonal Elevations (supports asymmetric columns & rows!)
 */
function drawOrthogonalProjections(ctx, config, specs, boxX, boxY, boxW, boxH) {
  const metrics = getLayoutMetrics(config);
  const maxSpanX = specs.totalWidth + specs.totalDepth + 55;
  const maxSpanY = specs.totalHeight + specs.totalDepth + 50;
  const pxPerCm = Math.min((boxW - 150) / maxSpanX, (boxH - 130) / maxSpanY);

  const wPx = config.width * pxPerCm;
  const topWPx = specs.totalWidth * pxPerCm;
  const bhPx = config.bodyHeight * pxPerCm;
  const legPx = specs.legHeight * pxPerCm;
  const topTPx = specs.topThickness * pxPerCm;
  const dPx = config.depth * pxPerCm;
  const topDPx = specs.totalDepth * pxPerCm;
  const totalHPx = specs.totalHeight * pxPerCm;

  // --- A. FRONT ELEVATION ---
  const fx = boxX + 90;
  const fyBottom = boxY + 62 + totalHPx;
  const bodyX = fx + (topWPx - wPx) / 2;
  const bodyCenterX = bodyX + wPx / 2;
  const bodyTopY = fyBottom - legPx - bhPx;

  ctx.strokeStyle = '#1c1814';
  ctx.lineWidth = 2.2;

  ctx.fillStyle = '#f6f3ec';
  ctx.fillRect(fx, bodyTopY - topTPx, topWPx, topTPx);
  ctx.strokeRect(fx, bodyTopY - topTPx, topWPx, topTPx);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bodyX, bodyTopY, wPx, bhPx);
  ctx.strokeRect(bodyX, bodyTopY, wPx, bhPx);

  // Asymmetric modules drawn to exact scale
  const tPx = config.thickness * pxPerCm;
  const innerTopY = bodyTopY;

  // Precompute top Y offset of each row from bodyTopY
  const rowTopOffsets = [];
  let accY = 0;
  for (let r = 0; r < metrics.rows; r++) {
    rowTopOffsets.push(accY);
    accY += metrics.rowHeights[r] * pxPerCm;
  }

  (config.layout.modules || []).forEach((m) => {
    const mx = bodyCenterX + metrics.colLefts[m.col] * pxPerCm + 2;
    const my = innerTopY + rowTopOffsets[m.row] + 2;
    const mw = metrics.colWidths[m.col] * pxPerCm - 4;
    const mh = metrics.rowHeights[m.row] * pxPerCm - 4;

    ctx.strokeStyle = '#2d2620';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(mx, my, mw, mh);

    if (m.type === 'drawer') {
      ctx.strokeRect(mx + 5, my + 5, Math.max(4, mw - 10), Math.max(4, mh - 10));
      ctx.fillStyle = '#1c1814';
      ctx.fillRect(mx + mw / 2 - 8, my + mh / 2 - 2, 16, 4);
    } else if (m.type.startsWith('door_') || m.type.startsWith('glass_')) {
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = '#8b7b6b';
      ctx.lineWidth = 1.2;
      const isLeft = m.type.endsWith('_left');
      ctx.beginPath();
      ctx.moveTo(isLeft ? mx : mx + mw, my);
      ctx.lineTo(isLeft ? mx + mw : mx, my + mh / 2);
      ctx.lineTo(isLeft ? mx : mx + mw, my + mh);
      ctx.stroke();
      ctx.restore();

      if (m.type.startsWith('glass_')) {
        ctx.strokeStyle = '#6c8594';
        ctx.strokeRect(mx + 8, my + 8, Math.max(4, mw - 16), Math.max(4, mh - 16));
      }
    } else if (m.type === 'open') {
      ctx.strokeStyle = '#4e3424';
      for (let s = 1; s <= (m.shelves || 0); s++) {
        const sy = my + (mh * s) / (m.shelves + 1);
        ctx.beginPath();
        ctx.moveTo(mx, sy);
        ctx.lineTo(mx + mw, sy);
        ctx.stroke();
      }
    }
  });

  // Legs or plinth
  ctx.strokeStyle = '#1c1814';
  ctx.lineWidth = 2;
  if (config.legs.count === 0) {
    ctx.strokeRect(bodyX + 6, fyBottom - legPx, wPx - 12, legPx);
  } else {
    const countFront = config.legs.count / 2;
    const legW = Math.max(5, config.legs.thickness * pxPerCm);
    const inset = Math.max(legW * 0.9, 10);
    const tiltShift = Math.tan((config.legs.tilt * Math.PI) / 180) * legPx;
    for (let i = 0; i < countFront; i++) {
      const ratio = countFront === 1 ? 0.5 : i / (countFront - 1);
      const lx = bodyX + inset + ratio * (wPx - inset * 2);
      const dir = ratio < 0.45 ? -1 : ratio > 0.55 ? 1 : 0;
      ctx.beginPath();
      ctx.moveTo(lx - legW / 2, fyBottom - legPx);
      ctx.lineTo(lx - legW / 2 + dir * tiltShift, fyBottom);
      ctx.lineTo(lx + legW / 2 + dir * tiltShift, fyBottom);
      ctx.lineTo(lx + legW / 2, fyBottom - legPx);
      ctx.closePath();
      ctx.stroke();
    }
  }

  drawDimensionLine(ctx, fx, bodyTopY - topTPx, fx + topWPx, bodyTopY - topTPx, `${specs.totalWidth} cm`, -28, false);
  drawDimensionLine(ctx, fx, bodyTopY - topTPx, fx, fyBottom, `${specs.totalHeight} cm`, -44, true);
  drawDimensionLine(ctx, fx + topWPx, fyBottom - legPx, fx + topWPx, fyBottom, `${specs.legHeight} cm`, 26, true);
  drawDimensionLine(ctx, fx + topWPx, bodyTopY, fx + topWPx, fyBottom - legPx, `${config.bodyHeight} cm`, 26, true);

  ctx.fillStyle = '#221c16';
  ctx.font = '700 17px monospace';
  ctx.fillText('ALZADO FRONTAL', fx, fyBottom + 34);

  // --- B. SIDE PROFILE ---
  const sx = fx + topWPx + 115;
  const sBodyX = sx + (topDPx - dPx) / 2;

  ctx.strokeStyle = '#1c1814';
  ctx.lineWidth = 2.2;
  ctx.fillStyle = '#f6f3ec';
  ctx.fillRect(sx, bodyTopY - topTPx, topDPx, topTPx);
  ctx.strokeRect(sx, bodyTopY - topTPx, topDPx, topTPx);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sBodyX, bodyTopY, dPx, bhPx);
  ctx.strokeRect(sBodyX, bodyTopY, dPx, bhPx);

  if (config.legs.count === 0) {
    ctx.strokeRect(sBodyX + 5, fyBottom - legPx, dPx - 10, legPx);
  } else {
    const legW = Math.max(5, config.legs.thickness * pxPerCm);
    const tiltShift = Math.tan((config.legs.tilt * Math.PI) / 180) * legPx * 0.78;
    [
      { x: sBodyX + legW, dir: -1 },
      { x: sBodyX + dPx - legW, dir: 1 },
    ].forEach((leg) => {
      ctx.beginPath();
      ctx.moveTo(leg.x - legW / 2, fyBottom - legPx);
      ctx.lineTo(leg.x - legW / 2 + leg.dir * tiltShift, fyBottom);
      ctx.lineTo(leg.x + legW / 2 + leg.dir * tiltShift, fyBottom);
      ctx.lineTo(leg.x + legW / 2, fyBottom - legPx);
      ctx.closePath();
      ctx.stroke();
    });
  }

  drawDimensionLine(ctx, sx, bodyTopY - topTPx, sx + topDPx, bodyTopY - topTPx, `${specs.totalDepth} cm`, -28, false);
  ctx.fillStyle = '#221c16';
  ctx.font = '700 17px monospace';
  ctx.fillText('PERFIL LATERAL', sx, fyBottom + 34);

  // --- C. TOP PLAN VIEW ---
  const py = fyBottom + 90;
  ctx.strokeStyle = '#1c1814';
  ctx.lineWidth = 2.2;
  ctx.fillStyle = '#faf8f4';
  ctx.fillRect(fx, py, topWPx, topDPx);
  ctx.strokeRect(fx, py, topWPx, topDPx);

  ctx.save();
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = '#6c5f52';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bodyX, py + (topDPx - dPx) / 2, wPx, dPx);

  if (config.legs.count > 0) {
    const countRow = config.legs.count / 2;
    const inset = Math.max(config.legs.thickness * pxPerCm * 0.9, 10);
    const r = Math.max(4, (config.legs.thickness * pxPerCm) / 2);
    const zTop = py + (topDPx - dPx) / 2 + inset;
    const zBot = py + (topDPx + dPx) / 2 - inset;
    [zTop, zBot].forEach((zy) => {
      for (let i = 0; i < countRow; i++) {
        const ratio = countRow === 1 ? 0.5 : i / (countRow - 1);
        const lx = bodyX + inset + ratio * (wPx - inset * 2);
        ctx.beginPath();
        ctx.arc(lx, zy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  }
  ctx.restore();

  drawDimensionLine(ctx, fx, py + topDPx, fx + topWPx, py + topDPx, `${config.width} cm (cuerpo)`, 26, false);
  drawDimensionLine(ctx, fx, py, fx, py + topDPx, `${specs.totalDepth} cm`, -44, true);

  ctx.fillStyle = '#221c16';
  ctx.font = '700 17px monospace';
  ctx.fillText('PLANTA SUPERIOR (PROYECCIÓN DE PATAS)', fx, py + topDPx + 62);
}

/**
 * EXPORT 2: Complete 3D Technical Blueprint Sheet (A4 Landscape HD PNG or Print-to-PDF)
 */
export async function generateTechnicalBlueprintDataUrl(config, meta, { explodeAmount = 0 } = {}) {
  const specs = getTechnicalSpecs(config);
  const isoDataUrl = renderOffscreenView(config, {
    width: 1120,
    height: 1020,
    mode: 'technical',
    cameraPreset: 'isometric',
    openAmount: 0,
    explodeAmount,
  });
  const isoImg = await loadImage(isoDataUrl);

  const W = 2480;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#1c1814';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, W - 84, H - 84);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(52, 52, W - 104, H - 104);

  const splitX = 1280;
  ctx.beginPath();
  ctx.moveTo(splitX, 52);
  ctx.lineTo(splitX, H - 52);
  ctx.stroke();

  ctx.fillStyle = '#1c1814';
  ctx.font = '700 22px monospace';
  ctx.fillText('VISTAS ORTOGONALES ACOTADAS (cm)', 82, 98);
  drawOrthogonalProjections(ctx, config, specs, 76, 128, splitX - 110, H - 220);

  ctx.fillStyle = '#1c1814';
  ctx.font = '700 22px monospace';
  ctx.fillText(
    explodeAmount > 0.05 ? 'PERSPECTIVA ISOMÉTRICA 3D (EXPLOTADA)' : 'PERSPECTIVA ISOMÉTRICA 3D TÉCNICA',
    splitX + 36,
    98
  );

  ctx.drawImage(isoImg, splitX + 30, 120, 1100, 990);

  ctx.fillStyle = '#5c3a21';
  ctx.font = '600 18px monospace';
  ctx.fillText(
    `ENVOLVENTE 3D:  A ${specs.totalWidth} cm  ×  H ${specs.totalHeight} cm  ×  P ${specs.totalDepth} cm`,
    splitX + 36,
    1126
  );

  const boxTop = 1158;
  ctx.strokeStyle = '#1c1814';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(splitX, boxTop);
  ctx.lineTo(W - 52, boxTop);
  ctx.stroke();

  ctx.fillStyle = '#1c1814';
  ctx.font = '700 19px monospace';
  ctx.fillText('ESPECIFICACIONES DE CARPINTERÍA', splitX + 34, boxTop + 38);

  const specRows = [
    ['Medidas totales', `${specs.totalWidth} × ${specs.totalHeight} × ${specs.totalDepth} cm`],
    ['Cuerpo / Espesor placa', `${specs.bodyWidth} × ${specs.bodyHeight} × ${specs.bodyDepth} cm  (e = ${config.thickness} cm)`],
    ['Anchos de columnas', `${specs.colWidths.join(' / ')} cm`],
    ['Altos de filas', `${specs.rowHeights.join(' / ')} cm`],
    [
      'Patas / Apoyo',
      config.legs.count === 0
        ? 'Zócalo cerrado (8 cm)'
        : `${config.legs.count} patas ${specs.legStyleName} · H ${config.legs.height} cm · Incl. ${config.legs.tilt}°`,
    ],
    ['Madera y acabado', `${specs.woodName}${config.topWood !== 'same' ? ` / Tapa ${specs.topWoodName}` : ''} (${config.finishSheen})`],
    ['Tallado / Herrajes', `${specs.carvingName} · ${specs.hardwareName}`],
  ];

  ctx.font = '500 16px monospace';
  specRows.forEach(([k, v], i) => {
    const ry = boxTop + 74 + i * 33;
    ctx.fillStyle = '#6c5f52';
    ctx.fillText(`${k}:`, splitX + 34, ry);
    ctx.fillStyle = '#1c1814';
    ctx.fillText(v, splitX + 300, ry);
  });

  const titleY = H - 220;
  ctx.strokeStyle = '#1c1814';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(splitX, titleY);
  ctx.lineTo(W - 52, titleY);
  ctx.stroke();

  ctx.fillStyle = '#f7f4ee';
  ctx.fillRect(splitX + 1, titleY + 1, W - 53 - splitX, H - 53 - titleY);

  ctx.fillStyle = '#221c16';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText(meta.workshopName || 'Atelier Demeter', splitX + 34, titleY + 54);

  ctx.fillStyle = '#5c3a21';
  ctx.font = '700 22px sans-serif';
  ctx.fillText(config.name || 'Mueble de Estilo', splitX + 34, titleY + 94);

  ctx.fillStyle = '#5a4f43';
  ctx.font = '500 17px monospace';
  ctx.fillText(
    `CLIENTE: ${meta.clientName || '—'}    |    CÓDIGO: ${meta.projectCode || 'PRJ-001'}    |    FECHA: ${new Date().toLocaleDateString('es-AR')}`,
    splitX + 34,
    titleY + 136
  );

  return canvas.toDataURL('image/png');
}

export async function exportTechnicalBlueprintPNG(config, meta, options) {
  const dataUrl = await generateTechnicalBlueprintDataUrl(config, meta, options);
  downloadDataUrl(dataUrl, `${slugify(config.name)}-plano-tecnico-3d.png`);
}

export async function printTechnicalBlueprintPDF(config, meta, options) {
  const dataUrl = await generateTechnicalBlueprintDataUrl(config, meta, options);
  return openPrintWindow(
    dataUrl,
    `Plano Técnico 3D — ${config.name || 'Mueble'}`,
    'landscape',
    `${slugify(config.name)}-plano-tecnico-3d.png`
  );
}

/**
 * EXPORT 3: Workshop Cutlist & Wood Calculation Sheet (A4 Portrait PNG / PDF + CSV)
 */
export function generateWorkshopCutlistDataUrl(config, meta, pricing, { includeInternalCost = true } = {}) {
  const calc = calculateWoodAndQuote(config, pricing);
  const specs = getTechnicalSpecs(config);

  const W = 1754;
  const H = 2480;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Outer border
  ctx.strokeStyle = '#1c1814';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  // Header Banner
  ctx.fillStyle = '#f7f4ee';
  ctx.fillRect(50, 50, W - 100, 170);
  ctx.strokeStyle = 'rgba(34,28,22,0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(50, 220);
  ctx.lineTo(W - 50, 220);
  ctx.stroke();

  ctx.fillStyle = '#5c3a21';
  ctx.font = '700 20px monospace';
  ctx.fillText('HOJA DE DESPIECE Y COMPRA DE MADERA — USO INTERNO TALLER', 86, 98);

  ctx.fillStyle = '#221c16';
  ctx.font = '700 42px Georgia, serif';
  ctx.fillText(config.name || 'Mueble de Estilo', 86, 152);

  ctx.fillStyle = '#5a4f43';
  ctx.font = '500 20px sans-serif';
  ctx.fillText(
    `${meta.workshopName || 'Atelier Demeter'}  ·  Cliente: ${meta.clientName || '—'}  ·  ${specs.totalWidth}×${specs.totalHeight}×${specs.totalDepth} cm  ·  ${new Date().toLocaleDateString('es-AR')}`,
    86,
    194
  );

  // Summary KPI Cards
  const kpiY = 250;
  const kpiCards = [
    {
      label: `MADERA MACIZA (+${calc.summary.wastePct}% merma)`,
      value: `${calc.summary.bdFtTotalGross} p²`,
      sub: `Neto: ${calc.summary.bdFtTotalNet} pies tablares`,
    },
    {
      label: `SUPERFICIE / PLACAS (${calc.summary.boardSpec.width}×${calc.summary.boardSpec.length})`,
      value: `${calc.summary.boardsNeededBody} placa${calc.summary.boardsNeededBody > 1 ? 's' : ''}`,
      sub: `${calc.summary.areaPanelGross} m² c/ merma · Fondo: ${calc.summary.boardsNeededBack} pl.`,
    },
    {
      label: 'TOTAL PIEZAS A CORTAR',
      value: `${calc.summary.totalPieces} u.`,
      sub: `Lustre est.: ${calc.hardware.finishLiters} L (${calc.hardware.finishAreaM2} m²)`,
    },
  ];

  const cardW = (W - 172 - 40) / 3;
  kpiCards.forEach((k, idx) => {
    const x = 86 + idx * (cardW + 20);
    ctx.fillStyle = '#faf7f2';
    ctx.fillRect(x, kpiY, cardW, 126);
    ctx.strokeStyle = 'rgba(34,28,22,0.18)';
    ctx.strokeRect(x, kpiY, cardW, 126);

    ctx.fillStyle = '#756759';
    ctx.font = '700 15px monospace';
    ctx.fillText(k.label, x + 20, kpiY + 32);

    ctx.fillStyle = '#5c3a21';
    ctx.font = '700 36px monospace';
    ctx.fillText(k.value, x + 20, kpiY + 78);

    ctx.fillStyle = '#5a4f43';
    ctx.font = '500 16px sans-serif';
    ctx.fillText(k.sub, x + 20, kpiY + 108);
  });

  // Table 1: Grouped by Thickness (Compra de Madera)
  let y = 420;
  ctx.fillStyle = '#221c16';
  ctx.font = '700 22px monospace';
  ctx.fillText('1. RESUMEN POR GROSOR Y ESCUADRÍA (COMPRA DE MADERA)', 86, y);
  y += 22;

  ctx.fillStyle = '#ebe4d8';
  ctx.fillRect(86, y, W - 172, 40);
  ctx.fillStyle = '#221c16';
  ctx.font = '700 16px monospace';
  ctx.fillText('MADERA / MATERIAL', 102, y + 26);
  ctx.fillText('ESPESOR FIN.', 620, y + 26);
  ctx.fillText('BRUTO COM.', 820, y + 26);
  ctx.fillText('PIEZAS', 1020, y + 26);
  ctx.fillText('m² c/MERMA', 1180, y + 26);
  ctx.fillText('p² c/MERMA', 1420, y + 26);
  y += 40;

  ctx.font = '500 17px monospace';
  calc.groupsByThickness.forEach((g, idx) => {
    if (idx % 2 === 1) {
      ctx.fillStyle = '#faf8f4';
      ctx.fillRect(86, y, W - 172, 36);
    }
    ctx.fillStyle = '#221c16';
    ctx.fillText(`${g.woodName}${g.isSolidPost ? ' (Patas)' : ''}`, 102, y + 24);
    ctx.fillText(`${g.thicknessCm} cm`, 620, y + 24);
    ctx.fillText(g.roughLabel, 820, y + 24);
    ctx.fillText(`${g.pieceCount}`, 1020, y + 24);
    ctx.fillText(`${g.areaM2Gross} m²`, 1180, y + 24);
    ctx.fillStyle = '#5c3a21';
    ctx.fillText(`${g.bdFtGross} p²`, 1420, y + 24);
    y += 36;
  });

  // Table 2: Full Piece-by-Piece Cutlist
  y += 42;
  ctx.fillStyle = '#221c16';
  ctx.font = '700 22px monospace';
  ctx.fillText('2. LISTA DE CORTES PIEZA POR PIEZA', 86, y);
  y += 22;

  ctx.fillStyle = '#ebe4d8';
  ctx.fillRect(86, y, W - 172, 38);
  ctx.fillStyle = '#221c16';
  ctx.font = '700 15px monospace';
  ctx.fillText('PIEZA', 102, y + 24);
  ctx.fillText('CANT.', 730, y + 24);
  ctx.fillText('LARGO × ANCHO × ESP. (cm)', 840, y + 24);
  ctx.fillText('BRUTO', 1240, y + 24);
  ctx.fillText('m²', 1390, y + 24);
  ctx.fillText('p² NETO', 1510, y + 24);
  y += 38;

  ctx.font = '500 15.5px monospace';
  const maxCutRows = 26;
  calc.parts.slice(0, maxCutRows).forEach((p, idx) => {
    if (idx % 2 === 1) {
      ctx.fillStyle = '#faf8f4';
      ctx.fillRect(86, y, W - 172, 33);
    }
    ctx.fillStyle = '#221c16';
    const label = p.name.length > 44 ? `${p.name.slice(0, 42)}…` : p.name;
    ctx.fillText(label, 102, y + 22);
    ctx.fillText(`${p.qty}`, 742, y + 22);
    ctx.fillText(`${p.lengthCm} × ${p.widthCm} × ${p.thicknessCm}`, 840, y + 22);
    ctx.fillText(p.roughLabel, 1240, y + 22);
    ctx.fillText(`${p.areaM2}`, 1390, y + 22);
    ctx.fillText(`${p.bdFtNet}`, 1510, y + 22);
    y += 33;
  });

  if (calc.parts.length > maxCutRows) {
    ctx.fillStyle = '#756759';
    ctx.font = 'italic 15px sans-serif';
    ctx.fillText(`+ ${calc.parts.length - maxCutRows} piezas adicionales (ver exportación CSV completa).`, 102, y + 22);
    y += 32;
  }

  // Bottom Section: Hardware Shopping List + Internal Cost Summary
  const footY = Math.max(y + 42, H - 420);
  ctx.strokeStyle = 'rgba(34,28,22,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(86, footY);
  ctx.lineTo(W - 86, footY);
  ctx.stroke();

  ctx.fillStyle = '#221c16';
  ctx.font = '700 20px monospace';
  ctx.fillText('3. HERRAJES, VIDRIO Y LUSTRE', 86, footY + 38);

  const hwLines = [
    `Correderas telescópicas (${calc.hardware.slideLengthCm} cm): ${calc.hardware.drawerCount} pares`,
    `Bisagras cazoleta: ${calc.hardware.totalHinges} unidades`,
    `Tiradores / herrajes (${specs.hardwareName}): ${calc.hardware.totalHandles} unidades`,
    `Vidrio (puertas vidriadas): ${calc.hardware.glassAreaM2} m²`,
    `Lustre / laca estimado: ${calc.hardware.finishLiters} L (${calc.hardware.finishAreaM2} m²)`,
  ];
  ctx.font = '500 17px sans-serif';
  hwLines.forEach((line, i) => {
    ctx.fillStyle = '#3b332b';
    ctx.fillText(`•  ${line}`, 86, footY + 78 + i * 34);
  });

  if (includeInternalCost) {
    const cx = 960;
    ctx.fillStyle = '#f7f4ee';
    ctx.fillRect(cx, footY + 18, W - 86 - cx, 270);
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, footY + 18, W - 86 - cx, 270);

    ctx.fillStyle = '#5c3a21';
    ctx.font = '700 19px monospace';
    ctx.fillText('COSTO INTERNO Y MARGEN', cx + 26, footY + 54);

    const cur = calc.quote.currency;
    const costLines = [
      ['Madera + placas', formatMoney(calc.quote.woodCost, cur)],
      ['Herrajes + vidrio + lustre', formatMoney(calc.quote.hardwareCost + calc.quote.glassCost + calc.quote.finishCost, cur)],
      [`Mano de obra (${calc.quote.laborHours} hs)`, formatMoney(calc.quote.laborCost, cur)],
      ['Costo total taller', formatMoney(calc.quote.totalWorkshopCost, cur)],
    ];

    ctx.font = '500 17px monospace';
    costLines.forEach(([k, v], i) => {
      const ry = footY + 94 + i * 32;
      ctx.fillStyle = '#5a4f43';
      ctx.fillText(k, cx + 26, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#221c16';
      ctx.fillText(v, W - 112, ry);
      ctx.textAlign = 'left';
    });

    ctx.strokeStyle = 'rgba(92,58,33,0.3)';
    ctx.beginPath();
    ctx.moveTo(cx + 26, footY + 216);
    ctx.lineTo(W - 112, footY + 216);
    ctx.stroke();

    ctx.fillStyle = '#221c16';
    ctx.font = '700 20px sans-serif';
    ctx.fillText(`Precio sugerido (+${calc.quote.marginPct}%)`, cx + 26, footY + 256);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#5c3a21';
    ctx.font = '700 26px monospace';
    ctx.fillText(formatMoney(calc.quote.clientFinalPrice, cur), W - 112, footY + 258);
    ctx.textAlign = 'left';
  }

  return canvas.toDataURL('image/png');
}

export function exportWorkshopCutlistPNG(config, meta, pricing, options) {
  const dataUrl = generateWorkshopCutlistDataUrl(config, meta, pricing, options);
  downloadDataUrl(dataUrl, `${slugify(config.name)}-despiece-madera.png`);
}

export function printWorkshopCutlistPDF(config, meta, pricing, options) {
  const dataUrl = generateWorkshopCutlistDataUrl(config, meta, pricing, options);
  return openPrintWindow(
    dataUrl,
    `Despiece de Madera — ${config.name || 'Mueble'}`,
    'portrait',
    `${slugify(config.name)}-despiece-madera.png`
  );
}

export function exportWorkshopCutlistCSV(config, pricing) {
  const calc = calculateWoodAndQuote(config, pricing);
  const header = [
    'Categoria',
    'Pieza',
    'Material',
    'Cantidad',
    'Largo_cm',
    'Ancho_cm',
    'Espesor_cm',
    'Bruto_Comercial',
    'Area_m2',
    'Pies_Tablares_Neto',
  ];
  const rows = calc.parts.map((p) => [
    p.category,
    `"${p.name.replace(/"/g, '""')}"`,
    `"${p.woodName}"`,
    p.qty,
    p.lengthCm,
    p.widthCm,
    p.thicknessCm,
    `"${p.roughLabel}"`,
    p.areaM2,
    p.bdFtNet,
  ]);
  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  downloadDataUrl(url, `${slugify(config.name)}-despiece.csv`);
  URL.revokeObjectURL(url);
}

/**
 * EXPORT 4: Formal Client Quote (Presupuesto PDF / PNG A4 Vertical — NO internal costs exposed!)
 */
export async function generateClientQuoteDataUrl(config, meta, pricing) {
  const calc = calculateWoodAndQuote(config, pricing);
  const specs = getTechnicalSpecs(config);
  const wood = getWoodById(config.wood);
  const topWood = config.topWood === 'same' ? wood : getWoodById(config.topWood);

  const renderUrl = renderOffscreenView(config, {
    width: 1520,
    height: 920,
    mode: 'realistic',
    cameraPreset: '3/4',
    openAmount: 0,
  });
  const img = await loadImage(renderUrl);

  const W = 1754;
  const H = 2480;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fcfaf6';
  ctx.fillRect(0, 0, W, H);

  // Top Walnut Accent Bar
  ctx.fillStyle = '#5c3a21';
  ctx.fillRect(0, 0, W, 24);

  // Header with minimalist Demeter bust emblem
  drawDemeterEmblem(ctx, 96, 68, 108);
  ctx.fillStyle = '#221c16';
  ctx.font = '600 48px Cinzel, Georgia, serif';
  ctx.fillText((meta.workshopName || 'Atelier Demeter').toUpperCase(), 224, 124);

  ctx.fillStyle = '#756759';
  ctx.font = 'italic 24px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(meta.workshopContact || 'Ebanistería clásica y muebles a medida', 226, 162);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#9e7438';
  ctx.font = '700 22px monospace';
  ctx.fillText('PRESUPUESTO DE DISEÑO A MEDIDA', W - 96, 108);
  ctx.fillStyle = '#221c16';
  ctx.font = '600 21px monospace';
  ctx.fillText(`N° ${meta.projectCode || 'PRJ-001'}   ·   ${new Date().toLocaleDateString('es-AR')}`, W - 96, 146);
  ctx.fillStyle = '#5a4f43';
  ctx.font = '500 20px sans-serif';
  ctx.fillText(`Cliente: ${meta.clientName || '—'}`, W - 96, 180);
  ctx.textAlign = 'left';

  ctx.strokeStyle = 'rgba(34,28,22,0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, 212);
  ctx.lineTo(W - 96, 212);
  ctx.stroke();

  // Furniture Title
  ctx.fillStyle = '#221c16';
  ctx.font = '700 42px Georgia, serif';
  ctx.fillText(config.name || 'Mueble de Estilo Personalizado', 96, 280);

  // Large Realistic Hero Render
  ctx.drawImage(img, 96, 314, W - 192, 940);
  ctx.strokeStyle = 'rgba(34,28,22,0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(96, 314, W - 192, 940);

  // Specifications Block
  let sy = 1320;
  ctx.fillStyle = '#5c3a21';
  ctx.font = '700 20px monospace';
  ctx.fillText('DETALLE DEL MUEBLE DISEÑADO', 96, sy);
  sy += 36;

  const specItems = [
    ['Dimensiones exteriores', `${specs.totalWidth} cm (ancho) × ${specs.totalHeight} cm (alto) × ${specs.totalDepth} cm (prof.)`],
    ['Madera y terminación', `${specs.woodName}${config.topWood !== 'same' ? ` con tapa en ${specs.topWoodName}` : ''} — acabado ${config.finishSheen}`],
    ['Base / Patas', config.legs.count === 0 ? 'Zócalo cerrado a piso' : `${config.legs.count} patas estilo ${specs.legStyleName} (altura ${config.legs.height} cm)`],
    ['Distribución interior', `${specs.drawerCount} cajones · ${specs.doorCount} puertas · ${specs.glassCount} puertas vidriadas · ${specs.shelfCount} estantes`],
    ['Tallado / Grabado', `${specs.carvingName}`],
    ['Herrajes', `${specs.hardwareName}`],
  ];

  specItems.forEach(([k, v], idx) => {
    const ry = sy + idx * 46;
    ctx.fillStyle = '#756759';
    ctx.font = '600 20px sans-serif';
    ctx.fillText(k, 96, ry);
    ctx.fillStyle = '#221c16';
    ctx.font = '500 20px sans-serif';
    ctx.fillText(v, 470, ry);
    ctx.strokeStyle = 'rgba(34,28,22,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(96, ry + 14);
    ctx.lineTo(W - 96, ry + 14);
    ctx.stroke();
  });

  // Swatch dots
  ctx.fillStyle = wood.baseColor;
  ctx.beginPath();
  ctx.arc(W - 140, sy + 40, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#221c16';
  ctx.stroke();
  if (config.topWood !== 'same') {
    ctx.fillStyle = topWood.baseColor;
    ctx.beginPath();
    ctx.arc(W - 196, sy + 40, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Price Box (clean client-facing total only!)
  const priceY = 1690;
  ctx.fillStyle = '#f3ede2';
  ctx.fillRect(96, priceY, W - 192, 240);
  ctx.strokeStyle = '#5c3a21';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(96, priceY, W - 192, 240);

  const cur = calc.quote.currency;
  ctx.fillStyle = '#5a4f43';
  ctx.font = '700 20px monospace';
  ctx.fillText('INVERSIÓN TOTAL DEL PROYECTO', 140, priceY + 60);

  ctx.fillStyle = '#221c16';
  ctx.font = '700 64px Georgia, serif';
  ctx.fillText(formatMoney(calc.quote.clientFinalPrice, cur), 140, priceY + 140);

  ctx.fillStyle = '#5c3a21';
  ctx.font = '600 21px sans-serif';
  ctx.fillText(
    `Seña para inicio de obra (${calc.quote.depositPct}%): ${formatMoney(calc.quote.depositAmount, cur)}   ·   Saldo contra entrega: ${formatMoney(calc.quote.clientFinalPrice - calc.quote.depositAmount, cur)}`,
    140,
    priceY + 196
  );

  // Commercial Terms
  const termsY = 2005;
  ctx.fillStyle = '#221c16';
  ctx.font = '700 20px monospace';
  ctx.fillText('CONDICIONES COMERCIALES', 96, termsY);

  ctx.fillStyle = '#4f463c';
  ctx.font = '500 20px sans-serif';
  const terms = [
    `•  Plazo estimado de fabricación: ${calc.quote.deliveryDays} días corridos a partir de la confirmación y seña.`,
    `•  Validez de este presupuesto: ${calc.quote.validityDays} días corridos desde la fecha de emisión.`,
    `•  Observaciones: ${calc.quote.quoteNotes || 'Fabricación artesanal a medida según especificaciones aprobadas.'}`,
  ];
  terms.forEach((line, i) => {
    ctx.fillText(line, 96, termsY + 46 + i * 40);
  });

  // Footer
  ctx.strokeStyle = 'rgba(34,28,22,0.14)';
  ctx.beginPath();
  ctx.moveTo(96, H - 140);
  ctx.lineTo(W - 96, H - 140);
  ctx.stroke();

  ctx.fillStyle = '#847667';
  ctx.font = '500 18px sans-serif';
  ctx.fillText(
    `${meta.workshopName || 'Atelier Demeter'}  ·  Las vetas y tonalidades de la madera natural son únicas en cada pieza.`,
    96,
    H - 92
  );

  return canvas.toDataURL('image/png');
}

export async function exportClientQuotePNG(config, meta, pricing) {
  const dataUrl = await generateClientQuoteDataUrl(config, meta, pricing);
  downloadDataUrl(dataUrl, `${slugify(config.name)}-presupuesto-cliente.png`);
}

export async function printClientQuotePDF(config, meta, pricing) {
  const dataUrl = await generateClientQuoteDataUrl(config, meta, pricing);
  return openPrintWindow(
    dataUrl,
    `Presupuesto — ${config.name || 'Mueble'}`,
    'portrait',
    `${slugify(config.name)}-presupuesto-cliente.png`
  );
}

/**
 * Helper to wrap long lines on a 2D export canvas cleanly.
 */
function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text || '').split(' ');
  let line = '';
  let curY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

/**
 * EXPORT 5: Carpenter's Workshop Tools, Joinery & Fabrication Guide (A4 Portrait PNG / PDF)
 */
export function generateWorkshopToolsGuideDataUrl(config, meta, pricing) {
  const plan = analyzeWorkshopPlan(config, pricing);
  const specs = getTechnicalSpecs(config);

  const W = 1754;
  const H = 2480;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#1c1814';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  // Header Banner with Demeter Emblem
  ctx.fillStyle = '#f7f4ee';
  ctx.fillRect(50, 50, W - 100, 174);
  ctx.strokeStyle = 'rgba(34,28,22,0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(50, 224);
  ctx.lineTo(W - 50, 224);
  ctx.stroke();

  drawDemeterEmblem(ctx, 84, 82, 106);

  ctx.fillStyle = '#5c3a21';
  ctx.font = '700 19px monospace';
  ctx.fillText('GUÍA DE HERRAMIENTAS Y FABRICACIÓN — USO TALLER', 214, 102);

  ctx.fillStyle = '#221c16';
  ctx.font = '600 40px Cinzel, Georgia, serif';
  ctx.fillText(config.name || 'Mueble de Estilo', 214, 154);

  ctx.fillStyle = '#5a4f43';
  ctx.font = '500 19px sans-serif';
  ctx.fillText(
    `${meta.workshopName || 'Atelier Demeter'}  ·  ${specs.totalWidth}×${specs.totalHeight}×${specs.totalDepth} cm  ·  ${specs.woodName}  ·  ${new Date().toLocaleDateString('es-AR')}`,
    214,
    194
  );

  // Two-column layout for Power Tools (Left) & Hand Tools + Joinery (Right)
  const col1X = 86;
  const col2X = 910;
  const colW = 760;

  let y1 = 276;
  ctx.fillStyle = '#4e3424';
  ctx.font = '700 21px monospace';
  ctx.fillText(`1. HERRAMIENTAS ELÉCTRICAS (${plan.powerTools.length})`, col1X, y1);
  y1 += 24;

  plan.powerTools.forEach((t) => {
    ctx.fillStyle = '#faf8f4';
    ctx.fillRect(col1X, y1, colW, 114);
    ctx.strokeStyle = 'rgba(34,28,22,0.15)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(col1X, y1, colW, 114);

    ctx.fillStyle = '#221c16';
    ctx.font = '700 19px sans-serif';
    ctx.fillText(t.name, col1X + 16, y1 + 30);

    ctx.fillStyle = t.priority === 'esencial' ? '#5c3a21' : '#756759';
    ctx.font = '700 14px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(t.priority.toUpperCase(), col1X + colW - 16, y1 + 28);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#4f463c';
    ctx.font = '500 15.5px sans-serif';
    drawWrappedText(ctx, t.reason, col1X + 16, y1 + 56, colW - 32, 20);

    ctx.fillStyle = '#5c3a21';
    ctx.font = '500 14px monospace';
    drawWrappedText(ctx, t.accessories, col1X + 16, y1 + 88, colW - 32, 18);

    y1 += 126;
  });

  // Right Column: Hand Tools + Joinery + Alerts
  let y2 = 276;
  ctx.fillStyle = '#4e3424';
  ctx.font = '700 21px monospace';
  ctx.fillText(`2. HERRAMIENTAS MANUALES Y BANCO (${plan.handTools.length})`, col2X, y2);
  y2 += 24;

  plan.handTools.forEach((t) => {
    ctx.fillStyle = '#faf8f4';
    ctx.fillRect(col2X, y2, colW, 114);
    ctx.strokeStyle = 'rgba(34,28,22,0.15)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(col2X, y2, colW, 114);

    ctx.fillStyle = '#221c16';
    ctx.font = '700 19px sans-serif';
    ctx.fillText(t.name, col2X + 16, y2 + 30);

    ctx.fillStyle = '#4f463c';
    ctx.font = '500 15.5px sans-serif';
    drawWrappedText(ctx, t.reason, col2X + 16, y2 + 56, colW - 32, 20);

    ctx.fillStyle = '#5c3a21';
    ctx.font = '500 14px monospace';
    drawWrappedText(ctx, t.spec, col2X + 16, y2 + 88, colW - 32, 18);

    y2 += 126;
  });

  // Joinery under right column
  y2 += 20;
  ctx.fillStyle = '#4e3424';
  ctx.font = '700 21px monospace';
  ctx.fillText('3. ENSAMBLES RECOMENDADOS', col2X, y2);
  y2 += 26;

  plan.recommendedJoints.forEach((j) => {
    ctx.fillStyle = '#221c16';
    ctx.font = '700 16px sans-serif';
    ctx.fillText(`• ${j.part}:`, col2X, y2);
    ctx.fillStyle = '#4f463c';
    ctx.font = '500 15.5px sans-serif';
    y2 = drawWrappedText(ctx, j.joint, col2X + 18, y2 + 22, colW - 22, 20) + 10;
  });

  // Bottom Full-Width Section: Design Alerts + Step-by-Step Fabrication Order
  let yb = Math.max(y1, y2) + 28;
  ctx.strokeStyle = 'rgba(34,28,22,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(86, yb);
  ctx.lineTo(W - 86, yb);
  ctx.stroke();

  yb += 38;
  ctx.fillStyle = '#4e3424';
  ctx.font = '700 21px monospace';
  ctx.fillText('4. REVISIÓN TÉCNICA Y ORDEN SUGERIDO DE FABRICACIÓN', 86, yb);
  yb += 26;

  plan.designAlerts.forEach((al) => {
    ctx.fillStyle = al.level === 'warning' ? 'rgba(186, 120, 32, 0.12)' : '#f5f2eb';
    ctx.fillRect(86, yb, W - 172, 64);
    ctx.strokeStyle = al.level === 'warning' ? '#9e6216' : 'rgba(34,28,22,0.16)';
    ctx.strokeRect(86, yb, W - 172, 64);
    ctx.fillStyle = '#221c16';
    ctx.font = '700 16.5px sans-serif';
    ctx.fillText(`[${al.level === 'warning' ? 'ATENCIÓN' : al.level === 'ok' ? 'OK' : 'NOTA'}] ${al.title}`, 106, yb + 26);
    ctx.fillStyle = '#4f463c';
    ctx.font = '500 15px sans-serif';
    ctx.fillText(al.detail.slice(0, 128), 106, yb + 50);
    yb += 74;
  });

  yb += 16;
  plan.workflowSteps.forEach((st) => {
    if (yb > H - 105) return;
    // Empty printable checkbox
    ctx.strokeStyle = '#4e3424';
    ctx.lineWidth = 2;
    ctx.strokeRect(88, yb - 16, 20, 20);

    ctx.fillStyle = '#221c16';
    ctx.font = '700 17px sans-serif';
    ctx.fillText(st.title, 122, yb);

    ctx.fillStyle = '#5a4f43';
    ctx.font = '500 15.5px sans-serif';
    yb = drawWrappedText(ctx, st.detail, 122, yb + 22, W - 210, 20) + 14;
  });

  return canvas.toDataURL('image/png');
}

export function exportWorkshopToolsGuidePNG(config, meta, pricing) {
  const dataUrl = generateWorkshopToolsGuideDataUrl(config, meta, pricing);
  downloadDataUrl(dataUrl, `${slugify(config.name)}-guia-herramientas-taller.png`);
}

export function printWorkshopToolsGuidePDF(config, meta, pricing) {
  const dataUrl = generateWorkshopToolsGuideDataUrl(config, meta, pricing);
  return openPrintWindow(
    dataUrl,
    `Guía de Herramientas — ${config.name || 'Mueble'}`,
    'portrait',
    `${slugify(config.name)}-guia-herramientas-taller.png`
  );
}

/**
 * EXPORT 6: 2D Sheet Cut Optimizer Visual Diagram (A4 Landscape PNG / PDF)
 */
export function generateCutOptimizerDataUrl(config, meta, pricing, { respectGrain = true, kerfCm = 0.3 } = {}) {
  const calc = calculateWoodAndQuote(config, pricing);
  const opt = optimizeBoardCuts(calc.parts, calc.summary.boardSpec, { respectGrain, kerfCm });

  const W = 2480;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#1c1814';
  ctx.lineWidth = 3;
  ctx.strokeRect(44, 44, W - 88, H - 88);

  // Header
  ctx.fillStyle = '#f7f4ee';
  ctx.fillRect(46, 46, W - 92, 146);
  ctx.strokeStyle = 'rgba(34,28,22,0.18)';
  ctx.beginPath();
  ctx.moveTo(46, 192);
  ctx.lineTo(W - 46, 192);
  ctx.stroke();

  drawDemeterEmblem(ctx, 74, 68, 98);

  ctx.fillStyle = '#4e3424';
  ctx.font = '700 18px monospace';
  ctx.fillText('DIAGRAMA DE CORTES EN PLACA 2D — OPTIMIZADOR DE TALLER', 194, 96);

  ctx.fillStyle = '#221c16';
  ctx.font = '600 38px Cinzel, Georgia, serif';
  ctx.fillText(config.name || 'Mueble de Estilo', 194, 142);

  ctx.fillStyle = '#5a4f43';
  ctx.font = '500 18px monospace';
  ctx.fillText(
    `PLACA: ${opt.boardSpec.length}×${opt.boardSpec.width} cm  ·  PLACAS: ${opt.boardCount}  ·  APROVECHAMIENTO: ${opt.efficiencyPct}%  ·  SIERRA: ${opt.kerfMm} mm  ·  VETA: ${respectGrain ? 'RESPETADA' : 'LIBRE'}`,
    194,
    176
  );

  // Grid of boards (up to 4 per page cleanly)
  const sheetsToDraw = opt.sheets.slice(0, 4);
  const cols = sheetsToDraw.length === 1 ? 1 : 2;
  const rows = Math.ceil(sheetsToDraw.length / cols);
  const areaX = 76;
  const areaY = 224;
  const areaW = W - 152;
  const areaH = H - 300;
  const cellW = areaW / cols;
  const cellH = areaH / rows;

  const catColors = {
    Estructura: '#e9dfd0',
    Tapa: '#dec8ab',
    Frentes: '#d6be9c',
    Estantes: '#ede4d5',
    'Interiores (Cajones)': '#e2e6de',
  };

  sheetsToDraw.forEach((sh, idx) => {
    const c = idx % cols;
    const r = Math.floor(idx / cols);
    const ox = areaX + c * cellW + 18;
    const oy = areaY + r * cellH + 38;
    const maxW = cellW - 44;
    const maxH = cellH - 72;

    const scale = Math.min(maxW / sh.lengthCm, maxH / sh.widthCm);
    const bw = sh.lengthCm * scale;
    const bh = sh.widthCm * scale;

    ctx.fillStyle = '#221c16';
    ctx.font = '700 20px monospace';
    ctx.fillText(
      `PLACA #${sh.index} (${sh.lengthCm} × ${sh.widthCm} cm) — ${sh.placements.length} piezas · Uso ${sh.efficiencyPct}%`,
      ox,
      oy - 12
    );

    // Unused board background with subtle hatch look
    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(ox, oy, bw, bh);
    ctx.strokeStyle = '#1c1814';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(ox, oy, bw, bh);

    // Placed cut pieces
    sh.placements.forEach((p) => {
      const px = ox + p.x * scale;
      const py = oy + p.y * scale;
      const pw = p.w * scale;
      const ph = p.h * scale;

      ctx.fillStyle = catColors[p.category] || '#e8decb';
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = '#4e3424';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(px, py, pw, ph);

      if (pw > 56 && ph > 24) {
        ctx.fillStyle = '#221c16';
        ctx.font = '700 13px sans-serif';
        ctx.fillText(p.shortLabel, px + 6, py + 17, pw - 10);
        if (ph > 38) {
          ctx.fillStyle = '#5c3a21';
          ctx.font = '600 12px monospace';
          ctx.fillText(`${p.w}×${p.h}`, px + 6, py + 33, pw - 10);
        }
      }
    });
  });

  return canvas.toDataURL('image/png');
}

export function exportCutOptimizerPNG(config, meta, pricing, options) {
  const dataUrl = generateCutOptimizerDataUrl(config, meta, pricing, options);
  downloadDataUrl(dataUrl, `${slugify(config.name)}-diagrama-cortes-2d.png`);
}

export function printCutOptimizerPDF(config, meta, pricing, options) {
  const dataUrl = generateCutOptimizerDataUrl(config, meta, pricing, options);
  return openPrintWindow(
    dataUrl,
    `Diagrama de Cortes 2D — ${config.name || 'Mueble'}`,
    'landscape',
    `${slugify(config.name)}-diagrama-cortes-2d.png`
  );
}


