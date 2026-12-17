import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildFurniture3D } from '../engine/buildFurniture3D';
import { getTechnicalSpecs } from '../model/furnitureSchema';

const CAMERA_PRESETS = [
  { id: '3/4', label: '3/4' },
  { id: 'front', label: 'Frente' },
  { id: 'side', label: 'Lateral' },
  { id: 'detail', label: 'Detalle' },
  { id: 'iso', label: 'Isométrica' },
];

export default function Viewport3D({
  config,
  viewMode,
  selectedPart,
  onSelectPart,
  openAmount,
  onChangeOpenAmount,
  explodeAmount,
  onChangeExplodeAmount,
}) {
  const hostRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const furnitureGroupRef = useRef(null);
  const lightsRef = useRef({});
  const floorRef = useRef(null);
  const camAnimRef = useRef(null);
  const [activeCam, setActiveCam] = useState('3/4');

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

    // Studio photography light rig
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

    // Ground shadow catcher plane
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.ShadowMaterial({ opacity: 0.16 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);
    floorRef.current = floor;

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 0.65;
    controls.maxDistance = 6.5;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.target.set(0, 0.46, 0);
    controls.update();
    controlsRef.current = controls;

    // Click-to-select raycasting (ignores drags)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e) => {
      downPos = { x: e.clientX, y: e.clientY };
      camAnimRef.current = null; // Cancel camera preset glide on user interaction
    };

    const onPointerUp = (e) => {
      const dx = e.clientX - downPos.x;
      const dy = e.clientY - downPos.y;
      if (Math.hypot(dx, dy) > 5) return; // Was a drag, not a click

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const group = furnitureGroupRef.current;
      if (!group) return;

      const hits = raycaster
        .intersectObjects(group.children, true)
        .filter((h) => !h.object.userData?.isEdgeOverlay && h.object.isMesh);

      if (hits.length > 0) {
        const meta = hits[0].object.userData;
        if (meta?.partType) {
          onSelectPart({
            type: meta.partType,
            id: meta.partId || null,
            label: meta.label || 'Pieza seleccionada',
          });
        }
      } else {
        onSelectPart(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for crisp responsive viewport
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

    // Render loop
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

  // 2. Rebuild parametric 3D furniture whenever config, mode, selection, openAmount, or explodeAmount changes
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

    // Remove and dispose previous furniture group
    if (furnitureGroupRef.current) {
      scene.remove(furnitureGroupRef.current);
      furnitureGroupRef.current.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          // Do not dispose cached textures! Only dispose per-build materials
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

  // Smooth camera preset transition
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
    const dist = maxDim * 2.05;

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

  return (
    <div className="viewport-container" id="studio-viewport">
      <div className="viewport-canvas-host" ref={hostRef} />

      {/* Active 3D Selection Pill */}
      {selectedPart && (
        <div className="selection-indicator" role="status">
          <span>Editando: {selectedPart.label}</span>
          <button
            type="button"
            title="Deseleccionar pieza"
            onClick={() => onSelectPart(null)}
          >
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

      {/* Bottom Floating HUD */}
      <div className="viewport-hud-bottom">
        {/* Camera Angles */}
        <div className="hud-pill-group" role="group" aria-label="Ángulos de cámara">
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
          <span className="dims-caption">Ancho × Alto × Prof. · Clic en pieza para editar</span>
        </div>
      </div>
    </div>
  );
}
