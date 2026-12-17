import * as THREE from 'three';
import { buildFurniture3D } from './buildFurniture3D';
import { getTechnicalSpecs, getWoodById } from '../model/furnitureSchema';

/**
 * Triggers a browser download for a canvas or data URL.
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
function renderOffscreenView(config, { width = 1200, height = 900, mode = 'realistic', cameraPreset = '3/4', openAmount = 0, explodeAmount = 0 }) {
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

  // Build furniture mesh
  const furniture = buildFurniture3D(config, {
    mode,
    selectedPart: null,
    openAmount,
    explodeAmount,
  });
  scene.add(furniture);

  // Measure bounding box to frame camera accurately
  const box = new THREE.Box3().setFromObject(furniture);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z, 0.8);

  if (mode === 'realistic') {
    // Studio lighting rig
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

    // Soft shadow ground plane
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 12),
      new THREE.ShadowMaterial({ opacity: 0.16 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);
  } else {
    // Even crisp studio illumination for 3D CAD technical view
    const amb = new THREE.AmbientLight(0xffffff, 1.5);
    scene.add(amb);
    const dir = new THREE.DirectionalLight(0xffffff, 0.55);
    dir.position.set(3, 5, 4);
    scene.add(dir);
  }

  let camera;
  if (mode === 'technical' || cameraPreset === 'isometric') {
    // Orthographic true isometric camera for 3D technical blueprints!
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
      // '3/4' classic presentation angle
      camera.position.set(center.x + dist * 0.65, center.y + dist * 0.3, center.z + dist * 0.88);
      camera.lookAt(center);
    }
  }

  renderer.render(scene, camera);
  const dataUrl = renderer.domElement.toDataURL('image/png');

  // Cleanup GPU resources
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

  // Subtle architectural footer strip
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
    `${meta.workshopName || 'Atelier Carpintería'}  ·  Cliente: ${meta.clientName || '—'}  ·  ${specs.woodName}  ·  Grabado: ${specs.carvingName}`,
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

  // Warm parchment background
  ctx.fillStyle = '#f7f4ee';
  ctx.fillRect(0, 0, W, H);

  // Header
  ctx.fillStyle = '#221c16';
  ctx.font = '700 48px Georgia, serif';
  ctx.fillText(config.name || 'Propuesta de Diseño', 70, 92);

  ctx.fillStyle = '#736557';
  ctx.font = '500 22px sans-serif';
  ctx.fillText(
    `${meta.workshopName || 'Atelier Carpintería'}  ·  Propuesta para ${meta.clientName || 'Cliente'}  ·  ${new Date().toLocaleDateString('es-AR')}`,
    70,
    130
  );

  // Top right dimensions badge
  ctx.textAlign = 'right';
  ctx.fillStyle = '#5c3a21';
  ctx.font = '700 28px monospace';
  ctx.fillText(`${specs.totalWidth} × ${specs.totalHeight} × ${specs.totalDepth} cm`, W - 70, 92);
  ctx.fillStyle = '#847667';
  ctx.font = '500 18px sans-serif';
  ctx.fillText('Ancho × Alto Total × Profundidad', W - 70, 126);
  ctx.textAlign = 'left';

  // Hairline divider
  ctx.strokeStyle = 'rgba(34,28,22,0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(70, 158);
  ctx.lineTo(W - 70, 158);
  ctx.stroke();

  // 2×2 Grid of realistic views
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

    // Subtle label pill
    ctx.fillStyle = 'rgba(252, 250, 246, 0.92)';
    ctx.fillRect(c.x + 18, c.y + 18, 410, 38);
    ctx.fillStyle = '#221c16';
    ctx.font = '600 17px monospace';
    ctx.fillText(c.title, c.x + 32, c.y + 43);
  });

  // Material & spec footer strip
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

/**
 * Helper to draw an architectural dimension line (cota) on a 2D blueprint canvas.
 */
function drawDimensionLine(ctx, x1, y1, x2, y2, label, offset = 26, vertical = false) {
  ctx.save();
  ctx.strokeStyle = '#5c3a21';
  ctx.fillStyle = '#5c3a21';
  ctx.lineWidth = 1.8;

  if (!vertical) {
    const dy = y1 + offset;
    // Extension lines
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1, dy + Math.sign(offset) * 8);
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2, dy + Math.sign(offset) * 8);
    ctx.stroke();

    // Main line
    ctx.beginPath();
    ctx.moveTo(x1, dy);
    ctx.lineTo(x2, dy);
    ctx.stroke();

    // Architectural 45° tick marks
    [x1, x2].forEach((tx) => {
      ctx.beginPath();
      ctx.moveTo(tx - 6, dy + 6);
      ctx.lineTo(tx + 6, dy - 6);
      ctx.stroke();
    });

    // Label pill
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
 * Draws accurate 2D Orthogonal Elevations (Alzado Frontal, Perfil Lateral, Planta Superior)
 * with exact cm dimensions onto the technical sheet canvas.
 */
function drawOrthogonalProjections(ctx, config, specs, boxX, boxY, boxW, boxH) {
  // Compute uniform scale in px/cm so Front, Side, and Plan share one exact architectural scale!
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

  // --- A. FRONT ELEVATION (Alzado Frontal) ---
  const fx = boxX + 90;
  const fyBottom = boxY + 62 + totalHPx;
  const bodyX = fx + (topWPx - wPx) / 2;
  const bodyTopY = fyBottom - legPx - bhPx;

  ctx.strokeStyle = '#1c1814';
  ctx.lineWidth = 2.2;

  // Top
  ctx.fillStyle = '#f6f3ec';
  ctx.fillRect(fx, bodyTopY - topTPx, topWPx, topTPx);
  ctx.strokeRect(fx, bodyTopY - topTPx, topWPx, topTPx);

  // Carcass
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bodyX, bodyTopY, wPx, bhPx);
  ctx.strokeRect(bodyX, bodyTopY, wPx, bhPx);

  // Modules (drawers / doors / glass / open shelves)
  const tPx = config.thickness * pxPerCm;
  const cols = config.layout.columns;
  const rows = config.layout.rows;
  const innerW = wPx - tPx * 2;
  const innerH = bhPx - tPx;
  const colW = innerW / cols;
  const rowH = innerH / rows;

  (config.layout.modules || []).forEach((m) => {
    const mx = bodyX + tPx + m.col * colW + 2;
    const my = bodyTopY + m.row * rowH + 2;
    const mw = colW - 4;
    const mh = rowH - 4;
    ctx.strokeStyle = '#2d2620';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(mx, my, mw, mh);

    if (m.type === 'drawer') {
      ctx.strokeRect(mx + 5, my + 5, Math.max(4, mw - 10), Math.max(4, mh - 10));
      // Handle center dot
      ctx.fillStyle = '#1c1814';
      ctx.fillRect(mx + mw / 2 - 8, my + mh / 2 - 2, 16, 4);
    } else if (m.type.startsWith('door_') || m.type.startsWith('glass_')) {
      // Hinge swing dashed triangle indicator (standard carpentry blueprint notation!)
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
      // Internal shelves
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

  // Front elevation labels & dimensions
  drawDimensionLine(ctx, fx, bodyTopY - topTPx, fx + topWPx, bodyTopY - topTPx, `${specs.totalWidth} cm`, -28, false);
  drawDimensionLine(ctx, fx, bodyTopY - topTPx, fx, fyBottom, `${specs.totalHeight} cm`, -44, true);
  drawDimensionLine(ctx, fx + topWPx, fyBottom - legPx, fx + topWPx, fyBottom, `${specs.legHeight} cm`, 26, true);
  drawDimensionLine(ctx, fx + topWPx, bodyTopY, fx + topWPx, fyBottom - legPx, `${config.bodyHeight} cm`, 26, true);

  ctx.fillStyle = '#221c16';
  ctx.font = '700 17px monospace';
  ctx.fillText('ALZADO FRONTAL', fx, fyBottom + 34);

  // --- B. SIDE PROFILE (Perfil Lateral) ---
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

  // --- C. TOP PLAN VIEW (Planta Superior + Proyección de Patas) ---
  const py = fyBottom + 90;
  ctx.strokeStyle = '#1c1814';
  ctx.lineWidth = 2.2;
  ctx.fillStyle = '#faf8f4';
  ctx.fillRect(fx, py, topWPx, topDPx);
  ctx.strokeRect(fx, py, topWPx, topDPx);

  // Dashed carcass footprint
  ctx.save();
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = '#6c5f52';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bodyX, py + (topDPx - dPx) / 2, wPx, dPx);

  // Foot positions projected in plan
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
 * Combines 3D Isometric CAD view + True-scale Orthogonal Elevations + Carpentry Specs + Workshop Title Block.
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

  // Crisp architectural drawing paper background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Outer blueprint double border
  ctx.strokeStyle = '#1c1814';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, W - 84, H - 84);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(52, 52, W - 104, H - 104);

  // Vertical split between Left (Orthogonal 2D Plans) and Right (3D Isometric CAD + Title Block)
  const splitX = 1280;
  ctx.beginPath();
  ctx.moveTo(splitX, 52);
  ctx.lineTo(splitX, H - 52);
  ctx.stroke();

  // --- LEFT HALF: Orthogonal Plans ---
  ctx.fillStyle = '#1c1814';
  ctx.font = '700 22px monospace';
  ctx.fillText('VISTAS ORTOGONALES ACOTADAS (cm)', 82, 98);
  drawOrthogonalProjections(ctx, config, specs, 76, 128, splitX - 110, H - 220);

  // --- RIGHT HALF TOP: 3D Isometric Technical Drawing ---
  ctx.fillStyle = '#1c1814';
  ctx.font = '700 22px monospace';
  ctx.fillText(
    explodeAmount > 0.05 ? 'PERSPECTIVA ISOMÉTRICA 3D (EXPLOTADA)' : 'PERSPECTIVA ISOMÉTRICA 3D TÉCNICA',
    splitX + 36,
    98
  );

  ctx.drawImage(isoImg, splitX + 30, 120, 1100, 990);

  // Subtle 3D callout summary under isometric
  ctx.fillStyle = '#5c3a21';
  ctx.font = '600 18px monospace';
  ctx.fillText(
    `ENVOLVENTE 3D:  A ${specs.totalWidth} cm  ×  H ${specs.totalHeight} cm  ×  P ${specs.totalDepth} cm`,
    splitX + 36,
    1126
  );

  // --- RIGHT HALF BOTTOM: Specs Table + Workshop Title Block (Rótulo) ---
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
    ['Patas / Apoyo', config.legs.count === 0 ? 'Zócalo cerrado (8 cm)' : `${config.legs.count} patas ${specs.legStyleName} · H ${config.legs.height} cm · Incl. ${config.legs.tilt}°`],
    ['Distribución', `${config.layout.columns} col × ${config.layout.rows} filas (${specs.drawerCount} cajones, ${specs.doorCount} puertas, ${specs.glassCount} vidr., ${specs.shelfCount} estantes)`],
    ['Madera y acabado', `${specs.woodName}${config.topWood !== 'same' ? ` / Tapa ${specs.topWoodName}` : ''} (${config.finishSheen})`],
    ['Tallado / Grabado', `${specs.carvingName} (Escala ${Math.round(config.carving.scale * 100)}%, Ángulo ${config.carving.rotation}°)`],
    ['Herrajes', specs.hardwareName],
  ];

  ctx.font = '500 16.5px monospace';
  specRows.forEach(([k, v], i) => {
    const ry = boxTop + 76 + i * 34;
    ctx.fillStyle = '#6c5f52';
    ctx.fillText(`${k}:`, splitX + 34, ry);
    ctx.fillStyle = '#1c1814';
    ctx.fillText(v, splitX + 310, ry);
  });

  // Title Block (Rótulo profesional inferior)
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
  ctx.fillText(meta.workshopName || 'Atelier Carpintería', splitX + 34, titleY + 54);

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
  const win = window.open('', '_blank');
  if (!win) {
    // Fallback to PNG download if popups are blocked
    downloadDataUrl(dataUrl, `${slugify(config.name)}-plano-tecnico-3d.png`);
    return false;
  }
  win.document.write(`<!doctype html>
  <html lang="es">
    <head>
      <title>Plano Técnico 3D — ${config.name || 'Mueble'}</title>
      <style>
        @page { size: A4 landscape; margin: 6mm; }
        body { margin: 0; display: flex; align-items: center; justify-content: center; background: #fff; }
        img { width: 100%; height: auto; max-height: 100vh; object-fit: contain; }
      </style>
    </head>
    <body>
      <img src="${dataUrl}" onload="setTimeout(() => window.print(), 200)" />
    </body>
  </html>`);
  win.document.close();
  return true;
}
