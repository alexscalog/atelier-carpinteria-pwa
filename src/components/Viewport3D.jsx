import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Ruler, User, RotateCcw } from 'lucide-react';
import { buildFurniture3D } from '../engine/buildFurniture3D';
import { getTechnicalSpecs } from '../model/furnitureSchema';

const CAMERA_PRESETS = [
  { id: '3/4', label: '3/4' },
  { id: 'front', label: 'Frente' },
  { id: 'side', label: 'Lateral' },
  { id: 'detail', label: 'Detalle' },
  { id: 'iso', label: 'Iso' },
];

/**
 * Builds a tasteful 172 cm architectural human scale reference + subtle studio wall/baseboard.
 */
function createScaleReferenceGroup(furnitureWidthM, furnitureDepthM) {
  const group = new THREE.Group();
  group.name = 'ScaleReferenceGroup';

  // Stylized translucent architectural standing silhouette (exact 1.72 m = 172 cm height)
  const fig = new THREE.Group();
  const figMat = new THREE.MeshStandardMaterial({
    color: 0x7c7063,
    transparent: true,
    opacity: 0.34,
    roughness: 0.85,
  });

  // Legs (0..0.84 m)
  const legGeo = new THREE.CylinderGeometry(0.055, 0.042, 0.84, 14);
  const legL = new THREE.Mesh(legGeo, figMat);
  legL.position.set(-0.085, 0.42, 0);
  const legR = new THREE.Mesh(legGeo, figMat);
  legR.position.set(0.085, 0.42, 0);

  // Pelvis & Torso (0.84..1.44 m)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.13, 0.58, 18), figMat);
  torso.scale.set(1, 1, 0.62);
  torso.position.set(0, 1.13, 0);

  // Shoulders capsule
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), figMat);
  shoulders.scale.set(1.12, 0.42, 0.58);
  shoulders.position.set(0, 1.41, 0);

  // Arms
  const armGeo = new THREE.CylinderGeometry(0.04, 0.032, 0.56, 12);
  const armL = new THREE.Mesh(armGeo, figMat);
  armL.position.set(-0.22, 1.12, 0);
  armL.rotation.z = 0.09;
  const armR = new THREE.Mesh(armGeo, figMat);
  armR.position.set(0.22, 1.12, 0);
  armR.rotation.z = -0.09;

  // Neck & Head (top at exact 1.72 m)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.09, 12), figMat);
  neck.position.set(0, 1.49, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 16), figMat);
  head.scale.set(0.88, 1.08, 0.94);
  head.position.set(0, 1.61, 0);

  fig.add(legL, legR, torso, shoulders, armL, armR, neck, head);
  fig.position.set(-(furnitureWidthM / 2 + 0.44), 0, -0.06);
  group.add(fig);

  // Subtle architectural height marker line at 1.72 m
  const tickPts = [
    new THREE.Vector3(-(furnitureWidthM / 2 + 0.72), 1.72, -0.06),
    new THREE.Vector3(-(furnitureWidthM / 2 + 0.18), 1.72, -0.06),
  ];
  const tickLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(tickPts),
    new THREE.LineBasicMaterial({ color: 0x9e7438, transparent: true, opacity: 0.65 })
  );
  group.add(tickLine);

  // Subtle minimalist room backdrop wall + baseboard (zócalo) behind the furniture
  const wallZ = -(furnitureDepthM / 2 + 0.24);
  const wallW = Math.max(3.4, furnitureWidthM + 1.8);
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(wallW, 2.35),
    new THREE.MeshStandardMaterial({
      color: 0xf4efe6,
      roughness: 0.96,
      transparent: true,
      opacity: 0.72,
    })
  );
  wall.position.set(0, 1.175, wallZ);
  wall.receiveShadow = true;

  const baseboard = new THREE.Mesh(
    new THREE.BoxGeometry(wallW, 0.11, 0.018),
    new THREE.MeshStandardMaterial({ color: 0xe6dfd2, roughness: 0.85 })
  );
  baseboard.position.set(0, 0.055, wallZ + 0.01);
  group.add(wall, baseboard);

  return group;
}

export default function Viewport3D({
  config,
  viewMode,
  selectedPart,
  onSelectPart,
  openAmount,
  onChangeOpenAmount,
  explodeAmount,
  onChangeExplodeAmount,
  measureMode,
  onToggleMeasureMode,
  showScaleRef,
  onToggleScaleRef,
}) {
  const hostRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const furnitureGroupRef = useRef(null);
  const scaleGroupRef = useRef(null);
  const measureGroupRef = useRef(null);
  const lightsRef = useRef({});
  const floorRef = useRef(null);
  const camAnimRef = useRef(null);

  // Keep latest measureMode & handler accessible inside Three.js pointer event
  const measureModeRef = useRef(measureMode);
  measureModeRef.current = measureMode;
  const onSelectPartRef = useRef(onSelectPart);
  onSelectPartRef.current = onSelectPart;

  const [activeCam, setActiveCam] = useState('3/4');
  const [measurePts, setMeasurePts] = useState([]); // Array of 0, 1, or 2 THREE.Vector3

  const specs = getTechnicalSpecs(config);

  // 1. Initialize Three.js WebGLRenderer, Scene, Lighting & OrbitControls once
  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xede7dc);
    sceneRef.current = scene;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.05, 40);
    camera.position.set(1.65, 1.15, 2.25);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    rendererRef.current = renderer;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xfffaf2, 0xd8cec0, 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff6e8, 1.85);
    keyLight.position.set(2.8, 3.8, 3.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.4;
    keyLight.shadow.camera.right = 2.4;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -2.4;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xeef4fb, 0.62);
    fillLight.position.set(-2.6, 2.0, 1.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffe6c4, 0.5);
    rimLight.position.set(0.3, 2.2, -3.0);
    scene.add(rimLight);

    const techAmbient = new THREE.AmbientLight(0xffffff, 0);
    scene.add(techAmbient);

    lightsRef.current = { hemi, keyLight, fillLight, rimLight, techAmbient };

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.ShadowMaterial({ opacity: 0.16 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);
    floorRef.current = floor;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 0.65;
    controls.maxDistance = 6.8;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.target.set(0, 0.46, 0);
    controls.update();
    controlsRef.current = controls;

    // Click-to-select OR 3D Tape Measure raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e) => {
      downPos = { x: e.clientX, y: e.clientY };
      camAnimRef.current = null;
    };

    const onPointerUp = (e) => {
      const dx = e.clientX - downPos.x;
      const dy = e.clientY - downPos.y;
      if (Math.hypot(dx, dy) > 5) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const group = furnitureGroupRef.current;
      if (!group) return;

      const hits = raycaster
        .intersectObjects(group.children, true)
        .filter((h) => !h.object.userData?.isEdgeOverlay && h.object.isMesh);

      if (measureModeRef.current) {
        if (hits.length > 0) {
          const hitPt = hits[0].point.clone();
          setMeasurePts((prev) => (prev.length >= 2 ? [hitPt] : [...prev, hitPt]));
        }
        return;
      }

      if (hits.length > 0) {
        const meta = hits[0].object.userData;
        if (meta?.partType) {
          onSelectPartRef.current({
            type: meta.partType,
            id: meta.partId || null,
            label: meta.label || 'Pieza seleccionada',
          });
        }
      } else {
        onSelectPartRef.current(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (camAnimRef.current) {
        const { targetPos, targetLook } = camAnimRef.current;
        camera.position.lerp(targetPos, 0.12);
        controls.target.lerp(targetLook, 0.12);
        if (camera.position.distanceTo(targetPos) < 0.01) {
          camAnimRef.current = null;
        }
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  // 2. Rebuild parametric 3D furniture
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    if (!scene || !renderer) return;

    const isTech = viewMode === 'technical';
    scene.background = new THREE.Color(isTech ? 0xffffff : 0xede7dc);
    renderer.toneMapping = isTech ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = !isTech;

    const { hemi, keyLight, fillLight, rimLight, techAmbient } = lightsRef.current;
    if (hemi) {
      hemi.intensity = isTech ? 0.35 : 1.05;
      keyLight.intensity = isTech ? 0.45 : 1.85;
      fillLight.intensity = isTech ? 0.1 : 0.62;
      rimLight.intensity = isTech ? 0.0 : 0.5;
      techAmbient.intensity = isTech ? 1.45 : 0;
    }
    if (floorRef.current) {
      floorRef.current.visible = !isTech;
    }

    if (furnitureGroupRef.current) {
      scene.remove(furnitureGroupRef.current);
      furnitureGroupRef.current.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }

    const nextGroup = buildFurniture3D(config, {
      mode: viewMode,
      selectedPart,
      openAmount,
      explodeAmount,
    });
    scene.add(nextGroup);
    furnitureGroupRef.current = nextGroup;
  }, [config, viewMode, selectedPart, openAmount, explodeAmount]);

  // 3. Toggle 172 cm Human Scale Reference + Studio Wall
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (scaleGroupRef.current) {
      scene.remove(scaleGroupRef.current);
      scaleGroupRef.current.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      scaleGroupRef.current = null;
    }

    if (showScaleRef) {
      const sg = createScaleReferenceGroup(config.width * 0.01, config.depth * 0.01);
      scene.add(sg);
      scaleGroupRef.current = sg;
    }
  }, [showScaleRef, config.width, config.depth]);

  // 4. Render 3D Tape Measure pins & connecting line
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (measureGroupRef.current) {
      scene.remove(measureGroupRef.current);
      measureGroupRef.current.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      measureGroupRef.current = null;
    }

    if (!measureMode || measurePts.length === 0) return;

    const mg = new THREE.Group();
    const pinMat = new THREE.MeshBasicMaterial({ color: 0x9e3d33, depthTest: false });
    const pinGeo = new THREE.SphereGeometry(0.015, 14, 12);

    measurePts.forEach((pt) => {
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.copy(pt);
      pin.renderOrder = 999;
      mg.add(pin);
    });

    if (measurePts.length === 2) {
      const lineGeo = new THREE.BufferGeometry().setFromPoints(measurePts);
      const lineMat = new THREE.LineBasicMaterial({ color: 0x9e3d33, depthTest: false });
      const line = new THREE.Line(lineGeo, lineMat);
      line.renderOrder = 998;
      mg.add(line);
    }

    scene.add(mg);
    measureGroupRef.current = mg;
  }, [measureMode, measurePts]);

  // Clear points when turning off measure mode
  useEffect(() => {
    if (!measureMode) setMeasurePts([]);
  }, [measureMode]);

  const goToCameraPreset = (presetId) => {
    setActiveCam(presetId);
    const group = furnitureGroupRef.current;
    if (!group) return;

    const box = new THREE.Box3().setFromObject(group);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.9);
    const dist = maxDim * (showScaleRef ? 2.45 : 2.05);

    let pos = new THREE.Vector3(center.x + dist * 0.62, center.y + dist * 0.28, center.z + dist * 0.92);
    let look = center.clone();

    if (presetId === 'front') {
      pos = new THREE.Vector3(center.x, center.y + 0.04, center.z + dist * 1.08);
    } else if (presetId === 'side') {
      pos = new THREE.Vector3(center.x + dist * 1.05, center.y + 0.06, center.z + 0.06);
    } else if (presetId === 'detail') {
      pos = new THREE.Vector3(center.x + dist * 0.24, center.y + size.y * 0.06, center.z + dist * 0.6);
      look = new THREE.Vector3(center.x, center.y, center.z + size.z * 0.38);
    } else if (presetId === 'iso') {
      pos = new THREE.Vector3(center.x + dist * 0.85, center.y + dist * 0.65, center.z + dist * 0.85);
    }

    camAnimRef.current = { targetPos: pos, targetLook: look };
  };

  // Compute active 3D measurement readout in cm
  let measureReadout = null;
  if (measurePts.length === 2) {
    const a = measurePts[0];
    const b = measurePts[1];
    measureReadout = {
      dist: Math.round(a.distanceTo(b) * 1000) / 10,
      dx: Math.round(Math.abs(a.x - b.x) * 1000) / 10,
      dy: Math.round(Math.abs(a.y - b.y) * 1000) / 10,
      dz: Math.round(Math.abs(a.z - b.z) * 1000) / 10,
    };
  }

  return (
    <div
      className={`viewport-container ${measureMode ? 'measure-cursor' : ''}`}
      id="studio-viewport"
    >
      <div className="viewport-canvas-host" ref={hostRef} />

      {/* 3D Tape Measure Readout Pill */}
      {measureMode && (
        <div className="measure-banner" role="status">
          <Ruler size={14} />
          {measureReadout ? (
            <span>
              <strong>{measureReadout.dist} cm</strong> (ΔX {measureReadout.dx} · ΔY {measureReadout.dy} · ΔZ{' '}
              {measureReadout.dz} cm)
            </span>
          ) : measurePts.length === 1 ? (
            <span>Hacé clic en el segundo punto del mueble para medir</span>
          ) : (
            <span>Cinta métrica 3D: hacé clic en dos puntos del mueble</span>
          )}
          {measurePts.length > 0 && (
            <button type="button" title="Reiniciar medida" onClick={() => setMeasurePts([])}>
              <RotateCcw size={13} />
            </button>
          )}
        </div>
      )}

      {/* Active 3D Selection Pill */}
      {!measureMode && selectedPart && (
        <div className="selection-indicator" role="status">
          <span>Editando: {selectedPart.label}</span>
          <button type="button" title="Deseleccionar pieza" onClick={() => onSelectPart(null)}>
            ×
          </button>
        </div>
      )}

      {/* Technical 3D Dimension Legend Overlay */}
      {viewMode === 'technical' && (
        <div className="tech-overlay-legend" aria-label="Cotas técnicas">
          <strong>PLANO TÉCNICO 3D (cm)</strong>
          <div>Ancho total: {specs.totalWidth} cm</div>
          <div>Alto total: {specs.totalHeight} cm</div>
          <div>Profundidad: {specs.totalDepth} cm</div>
          <div>Cuerpo: {specs.bodyWidth} × {specs.bodyHeight} cm</div>
          <div>Patas: {config.legs.count === 0 ? 'Zócalo 8 cm' : `${config.legs.count} × H ${specs.legHeight} cm (${config.legs.tilt}°)`}</div>
          <div>Espesor placa: {config.thickness} cm</div>
        </div>
      )}

      {/* Bottom Floating HUD — Cleanly responsive for Desktop & Mobile */}
      <div className="viewport-hud-bottom">
        {/* Camera + 3D Tools Group */}
        <div className="hud-pill-group" role="group" aria-label="Cámara y herramientas 3D">
          {CAMERA_PRESETS.map((cam) => (
            <button
              key={cam.id}
              id={`cam-btn-${cam.id}`}
              type="button"
              className={`hud-cam-btn ${activeCam === cam.id ? 'active' : ''}`}
              onClick={() => goToCameraPreset(cam.id)}
            >
              {cam.label}
            </button>
          ))}
          <span className="hud-divider" aria-hidden="true" />
          <button
            id="btn-toggle-measure"
            type="button"
            className={`hud-cam-btn hud-tool-btn ${measureMode ? 'active' : ''}`}
            onClick={onToggleMeasureMode}
            title="Cinta métrica 3D: medir entre dos puntos"
          >
            <Ruler size={13} />
            <span>Medir</span>
          </button>
          <button
            id="btn-toggle-scale"
            type="button"
            className={`hud-cam-btn hud-tool-btn ${showScaleRef ? 'active' : ''}`}
            onClick={onToggleScaleRef}
            title="Mostrar silueta de escala humana (172 cm) y pared de referencia"
          >
            <User size={13} />
            <span>Escala</span>
          </button>
        </div>

        {/* Interactive Open & Explode Sliders */}
        <div className="hud-sliders-card">
          <label className="hud-mini-control" htmlFor="hud-open-slider">
            <span>Abrir</span>
            <input
              id="hud-open-slider"
              type="range"
              min="0"
              max="100"
              value={Math.round(openAmount * 100)}
              onChange={(e) => onChangeOpenAmount(Number(e.target.value) / 100)}
            />
          </label>
          <label className="hud-mini-control" htmlFor="hud-explode-slider">
            <span>Despiece</span>
            <input
              id="hud-explode-slider"
              type="range"
              min="0"
              max="100"
              value={Math.round(explodeAmount * 100)}
              onChange={(e) => onChangeExplodeAmount(Number(e.target.value) / 100)}
            />
          </label>
        </div>

        {/* Live Dimensions Badge */}
        <div className="hud-dims-badge" aria-label="Dimensiones exteriores">
          <span className="dims-mono">
            {specs.totalWidth} × {specs.totalHeight} × {specs.totalDepth} cm
          </span>
          <span className="dims-caption">
            {showScaleRef ? 'Referencia humana: 172 cm' : 'Ancho × Alto × Prof.'}
          </span>
        </div>
      </div>
    </div>
  );
}
