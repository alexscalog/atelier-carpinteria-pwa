import React, { useMemo } from 'react';
import { SlidersHorizontal, Footprints, LayoutGrid, Flower2, Hammer, Calculator } from 'lucide-react';
import {
  FURNITURE_PRESETS,
  WOOD_MATERIALS,
  HARDWARE_FINISHES,
  HARDWARE_STYLES,
  LEG_STYLES,
  TOP_PROFILES,
  APRON_STYLES,
  CARVING_PATTERNS,
  MODULE_TYPES,
  DOOR_OVERLAY_MODES,
  DRAWER_SLIDE_TYPES,
  getHardwareTech,
  resizeModules,
  buildDefaultModules,
  getLayoutMetrics,
  normalizeWeights,
} from '../model/furnitureSchema';
import { getCarvingThumbnail } from '../engine/proceduralTextures';
import CostingTab from './CostingTab';
import TallerTab from './TallerTab';

const TABS = [
  { id: 'general', label: 'General', Icon: SlidersHorizontal },
  { id: 'legs', label: 'Patas', Icon: Footprints },
  { id: 'modules', label: 'Módulos', Icon: LayoutGrid },
  { id: 'carving', label: 'Grabado', Icon: Flower2 },
  { id: 'taller', label: 'Taller', Icon: Hammer },
  { id: 'costos', label: 'Costos', Icon: Calculator },
];

export default function InspectorPanel({
  config,
  activeTab,
  onTabChange,
  selectedPart,
  onSelectPart,
  onUpdateConfig,
  onSelectPreset,
  activePresetId,
  pricing,
  onChangePricing,
  studioMeta,
  onNotify,
}) {
  const carvingThumbs = useMemo(() => {
    const map = {};
    CARVING_PATTERNS.forEach((p) => {
      map[p.id] = getCarvingThumbnail(p.id);
    });
    return map;
  }, []);

  const layoutM = useMemo(() => getLayoutMetrics(config), [config]);

  const updateField = (key, value) => {
    onUpdateConfig({ ...config, [key]: value });
  };

  const updateLegs = (patch) => {
    onUpdateConfig({
      ...config,
      legs: { ...config.legs, ...patch },
    });
  };

  const updateCarving = (patch) => {
    onUpdateConfig({
      ...config,
      carving: { ...config.carving, ...patch },
    });
  };

  const selectedLegId =
    selectedPart?.type === 'legs' && selectedPart?.id && selectedPart.id !== 'plinth'
      ? selectedPart.id
      : null;

  const legOverride = selectedLegId ? config.legs.overrides?.[selectedLegId] || {} : null;

  const updateSingleOrAllLegs = (field, value) => {
    if (selectedLegId) {
      const prevOv = config.legs.overrides || {};
      updateLegs({
        overrides: {
          ...prevOv,
          [selectedLegId]: { ...(prevOv[selectedLegId] || {}), [field]: value },
        },
      });
    } else {
      updateLegs({ [field]: value });
    }
  };

  const resetLegOverride = () => {
    if (!selectedLegId) return;
    const nextOv = { ...(config.legs.overrides || {}) };
    delete nextOv[selectedLegId];
    updateLegs({ overrides: nextOv });
  };

  const activeModuleId =
    selectedPart?.type === 'module' && selectedPart?.id
      ? selectedPart.id
      : config.layout.modules?.[0]?.id;

  const activeModule =
    (config.layout.modules || []).find((m) => m.id === activeModuleId) ||
    config.layout.modules?.[0];

  const updateModule = (modId, patch) => {
    const nextMods = (config.layout.modules || []).map((m) =>
      m.id === modId ? { ...m, ...patch } : m
    );
    onUpdateConfig({
      ...config,
      layout: { ...config.layout, modules: nextMods },
    });
  };

  const changeGrid = (columns, rows) => {
    const prevColW = normalizeWeights(config.layout.columnWeights, config.layout.columns);
    const prevRowW = normalizeWeights(config.layout.rowWeights, config.layout.rows);
    const nextColW = Array.from({ length: columns }, (_, i) => prevColW[i] ?? 1);
    const nextRowW = Array.from({ length: rows }, (_, i) => prevRowW[i] ?? 1);
    onUpdateConfig({
      ...config,
      layout: {
        columns,
        rows,
        columnWeights: nextColW,
        rowWeights: nextRowW,
        modules: resizeModules(config.layout.modules || [], columns, rows),
      },
    });
  };

  const updateColumnWeight = (colIdx, weight) => {
    const nextW = [...layoutM.colWeights];
    nextW[colIdx] = weight;
    onUpdateConfig({
      ...config,
      layout: { ...config.layout, columnWeights: nextW },
    });
  };

  const updateRowWeight = (rowIdx, weight) => {
    const nextW = [...layoutM.rowWeights];
    nextW[rowIdx] = weight;
    onUpdateConfig({
      ...config,
      layout: { ...config.layout, rowWeights: nextW },
    });
  };

  const applyAsymmetricPreset = (presetType) => {
    const c = config.layout.columns;
    const r = config.layout.rows;
    let colWeights = Array.from({ length: c }, () => 1);
    let rowWeights = Array.from({ length: r }, () => 1);

    if (presetType === 'center_wide') {
      if (c === 3) colWeights = [0.75, 1.5, 0.75];
      else if (c === 4) colWeights = [0.75, 1.25, 1.25, 0.75];
      else if (c === 2) colWeights = [0.7, 1.3];
      rowWeights = [...layoutM.rowWeights];
    } else if (presetType === 'top_slim') {
      colWeights = [...layoutM.colWeights];
      if (r === 2) rowWeights = [0.48, 1.22];
      else if (r === 3) rowWeights = [0.55, 1.05, 1.35];
      else if (r === 4) rowWeights = [0.55, 0.85, 1.15, 1.35];
    }

    onUpdateConfig({
      ...config,
      layout: { ...config.layout, columnWeights: colWeights, rowWeights },
    });
  };

  // Proportional CSS grid template strings mirroring the real asymmetric proportions!
  const matrixColsCss = layoutM.colWeights.map((w) => `${w.toFixed(2)}fr`).join(' ');
  const matrixRowsCss = layoutM.rowWeights.map((w) => `minmax(${Math.round(34 + w * 14)}px, ${w.toFixed(2)}fr)`).join(' ');

  return (
    <aside className="inspector-panel" aria-label="Inspector de diseño de mueble">
      <nav className="inspector-tabs" role="tablist">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            id={`tab-${id}`}
            role="tab"
            type="button"
            aria-selected={activeTab === id}
            className={`inspector-tab ${activeTab === id ? 'active' : ''}`}
            onClick={() => onTabChange(id)}
          >
            <Icon size={15} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="inspector-scroll">
        {/* ================= TAB 1: GENERAL ================= */}
        {activeTab === 'general' && (
          <>
            <section className="control-section">
              <h2 className="section-heading">Estilos de partida</h2>
              <div className="preset-list">
                {FURNITURE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    id={`preset-${p.id}`}
                    type="button"
                    className={`preset-card ${activePresetId === p.id ? 'active' : ''}`}
                    onClick={() => onSelectPreset(p)}
                  >
                    <span className="preset-card-title">{p.label}</span>
                    <span className="preset-card-meta">{p.subtitle}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="control-section">
              <h2 className="section-heading">Identificación y medidas</h2>
              <div className="field-row">
                <label className="field-header" htmlFor="furniture-name-input">
                  <span>Nombre del diseño</span>
                </label>
                <input
                  id="furniture-name-input"
                  type="text"
                  className="text-input"
                  value={config.name}
                  onChange={(e) => updateField('name', e.target.value)}
                />
              </div>

              <div className="field-row">
                <div className="field-header">
                  <label htmlFor="slider-width">Ancho del cuerpo</label>
                  <span className="field-value">{config.width} cm</span>
                </div>
                <input
                  id="slider-width"
                  type="range"
                  min="60"
                  max="240"
                  step="1"
                  value={config.width}
                  onChange={(e) => updateField('width', Number(e.target.value))}
                />
              </div>

              <div className="field-row">
                <div className="field-header">
                  <label htmlFor="slider-body-height">Alto del cuerpo</label>
                  <span className="field-value">{config.bodyHeight} cm</span>
                </div>
                <input
                  id="slider-body-height"
                  type="range"
                  min="40"
                  max="160"
                  step="1"
                  value={config.bodyHeight}
                  onChange={(e) => updateField('bodyHeight', Number(e.target.value))}
                />
              </div>

              <div className="field-row">
                <div className="field-header">
                  <label htmlFor="slider-depth">Profundidad</label>
                  <span className="field-value">{config.depth} cm</span>
                </div>
                <input
                  id="slider-depth"
                  type="range"
                  min="30"
                  max="75"
                  step="1"
                  value={config.depth}
                  onChange={(e) => updateField('depth', Number(e.target.value))}
                />
              </div>

              <div className="field-grid-2">
                <div className="field-row">
                  <div className="field-header">
                    <label htmlFor="slider-thickness">Espesor</label>
                    <span className="field-value">{config.thickness} cm</span>
                  </div>
                  <input
                    id="slider-thickness"
                    type="range"
                    min="1.8"
                    max="4.0"
                    step="0.2"
                    value={config.thickness}
                    onChange={(e) => updateField('thickness', Number(e.target.value))}
                  />
                </div>
                <div className="field-row">
                  <div className="field-header">
                    <label htmlFor="slider-overhang">Vuelo tapa</label>
                    <span className="field-value">{config.topOverhang} cm</span>
                  </div>
                  <input
                    id="slider-overhang"
                    type="range"
                    min="0"
                    max="5"
                    step="0.2"
                    value={config.topOverhang}
                    onChange={(e) => updateField('topOverhang', Number(e.target.value))}
                  />
                </div>
              </div>
            </section>

            <section className="control-section">
              <h2 className="section-heading">Tapa y faldón inferior</h2>
              <div className="field-grid-2">
                <div className="field-row">
                  <label className="field-header" htmlFor="select-top-profile">
                    <span>Perfil de tapa</span>
                  </label>
                  <select
                    id="select-top-profile"
                    className="select-input"
                    value={config.topProfile}
                    onChange={(e) => updateField('topProfile', e.target.value)}
                  >
                    {TOP_PROFILES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field-row">
                  <label className="field-header" htmlFor="select-apron-style">
                    <span>Faldón base</span>
                  </label>
                  <select
                    id="select-apron-style"
                    className="select-input"
                    value={config.apronStyle}
                    onChange={(e) => updateField('apronStyle', e.target.value)}
                  >
                    {APRON_STYLES.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            <section className="control-section">
              <h2 className="section-heading">Madera del cuerpo</h2>
              <div className="swatch-grid">
                {WOOD_MATERIALS.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    className={`swatch-btn ${config.wood === w.id ? 'active' : ''}`}
                    onClick={() => updateField('wood', w.id)}
                  >
                    <span className="swatch-circle" style={{ background: w.baseColor }} />
                    <span className="swatch-label">{w.name}</span>
                  </button>
                ))}
              </div>

              <div className="field-grid-2" style={{ marginTop: 4 }}>
                <div className="field-row">
                  <label className="field-header" htmlFor="select-top-wood">
                    <span>Tapa en contraste</span>
                  </label>
                  <select
                    id="select-top-wood"
                    className="select-input"
                    value={config.topWood}
                    onChange={(e) => updateField('topWood', e.target.value)}
                  >
                    <option value="same">Igual al cuerpo</option>
                    {WOOD_MATERIALS.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field-row">
                  <label className="field-header" htmlFor="select-sheen">
                    <span>Terminación</span>
                  </label>
                  <select
                    id="select-sheen"
                    className="select-input"
                    value={config.finishSheen}
                    onChange={(e) => updateField('finishSheen', e.target.value)}
                  >
                    <option value="mate">Mate natural</option>
                    <option value="satinado">Satinado</option>
                    <option value="brillante">Semibrillo</option>
                  </select>
                </div>
              </div>
            </section>

            <section className="control-section">
              <h2 className="section-heading">Herrajes y tiradores</h2>
              <div className="field-grid-2">
                <div className="field-row">
                  <label className="field-header" htmlFor="select-hw-style">
                    <span>Modelo</span>
                  </label>
                  <select
                    id="select-hw-style"
                    className="select-input"
                    value={config.hardwareStyle}
                    onChange={(e) => updateField('hardwareStyle', e.target.value)}
                  >
                    {HARDWARE_STYLES.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field-row">
                  <label className="field-header" htmlFor="select-hw-finish">
                    <span>Metal</span>
                  </label>
                  <select
                    id="select-hw-finish"
                    className="select-input"
                    value={config.hardwareFinish}
                    onChange={(e) => updateField('hardwareFinish', e.target.value)}
                  >
                    {HARDWARE_FINISHES.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>
          </>
        )}

        {/* ================= TAB 2: PATAS ================= */}
        {activeTab === 'legs' && (
          <>
            {selectedLegId && (
              <div
                style={{
                  padding: '9px 11px',
                  borderRadius: 8,
                  background: 'var(--accent-brass-soft)',
                  border: '1px solid var(--accent-brass)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  fontSize: 12,
                }}
              >
                <span>
                  Editando solo <strong>{selectedPart.label}</strong>
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  {Object.keys(legOverride || {}).length > 0 && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={resetLegOverride}>
                      Restaurar
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onSelectPart(null)}
                  >
                    Todas
                  </button>
                </div>
              </div>
            )}

            <section className="control-section">
              <h2 className="section-heading">Cantidad de apoyos</h2>
              <div className="seg-grid seg-grid-4">
                {[
                  { count: 0, label: 'Zócalo' },
                  { count: 4, label: '4 patas' },
                  { count: 6, label: '6 patas' },
                  { count: 8, label: '8 patas' },
                ].map((opt) => (
                  <button
                    key={opt.count}
                    id={`leg-count-${opt.count}`}
                    type="button"
                    className={`seg-btn ${config.legs.count === opt.count ? 'active' : ''}`}
                    onClick={() => updateLegs({ count: opt.count })}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </section>

            {config.legs.count > 0 && (
              <>
                <section className="control-section">
                  <h2 className="section-heading">
                    <span>Estilo de pata</span>
                    {selectedLegId && <span>Individual</span>}
                  </h2>
                  <div className="seg-grid seg-grid-2">
                    {LEG_STYLES.map((st) => {
                      const activeStyle = selectedLegId
                        ? legOverride.style ?? config.legs.style
                        : config.legs.style;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          className={`seg-btn ${activeStyle === st.id ? 'active' : ''}`}
                          onClick={() => updateSingleOrAllLegs('style', st.id)}
                        >
                          {st.name}
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="control-section">
                  <h2 className="section-heading">Geometría, inclinación y orientación</h2>

                  <div className="field-row">
                    <div className="field-header">
                      <label htmlFor="slider-leg-height">Altura</label>
                      <span className="field-value">
                        {selectedLegId ? legOverride.height ?? config.legs.height : config.legs.height} cm
                      </span>
                    </div>
                    <input
                      id="slider-leg-height"
                      type="range"
                      min="8"
                      max="45"
                      step="1"
                      value={selectedLegId ? legOverride.height ?? config.legs.height : config.legs.height}
                      onChange={(e) => updateSingleOrAllLegs('height', Number(e.target.value))}
                    />
                  </div>

                  <div className="field-row">
                    <div className="field-header">
                      <label htmlFor="slider-leg-thick">Grosor superior</label>
                      <span className="field-value">
                        {selectedLegId
                          ? legOverride.thickness ?? config.legs.thickness
                          : config.legs.thickness}{' '}
                        cm
                      </span>
                    </div>
                    <input
                      id="slider-leg-thick"
                      type="range"
                      min="3"
                      max="9"
                      step="0.2"
                      value={
                        selectedLegId
                          ? legOverride.thickness ?? config.legs.thickness
                          : config.legs.thickness
                      }
                      onChange={(e) => updateSingleOrAllLegs('thickness', Number(e.target.value))}
                    />
                  </div>

                  <div className="field-row">
                    <div className="field-header">
                      <label htmlFor="slider-leg-tilt">Inclinación hacia afuera</label>
                      <span className="field-value">
                        {selectedLegId ? legOverride.tilt ?? config.legs.tilt : config.legs.tilt}°
                      </span>
                    </div>
                    <input
                      id="slider-leg-tilt"
                      type="range"
                      min="0"
                      max="20"
                      step="1"
                      value={selectedLegId ? legOverride.tilt ?? config.legs.tilt : config.legs.tilt}
                      onChange={(e) => updateSingleOrAllLegs('tilt', Number(e.target.value))}
                    />
                  </div>

                  <div className="field-row">
                    <div className="field-header">
                      <label htmlFor="slider-leg-rot">Orientación / rotación axial</label>
                      <span className="field-value">
                        {selectedLegId ? legOverride.rotation ?? config.legs.rotation : config.legs.rotation}°
                      </span>
                    </div>
                    <input
                      id="slider-leg-rot"
                      type="range"
                      min="0"
                      max="90"
                      step="5"
                      value={
                        selectedLegId ? legOverride.rotation ?? config.legs.rotation : config.legs.rotation
                      }
                      onChange={(e) => updateSingleOrAllLegs('rotation', Number(e.target.value))}
                    />
                  </div>

                  <div className="toggle-row">
                    <span>Regatones metálicos en la base</span>
                    <button
                      type="button"
                      className={`toggle-switch ${config.legs.brassFoot ? 'on' : ''}`}
                      onClick={() => updateLegs({ brassFoot: !config.legs.brassFoot })}
                      aria-pressed={config.legs.brassFoot}
                    />
                  </div>
                </section>
              </>
            )}
          </>
        )}

        {/* ================= TAB 3: MÓDULOS ASIMÉTRICOS ================= */}
        {activeTab === 'modules' && (
          <>
            <section className="control-section">
              <h2 className="section-heading">Distribución frontal</h2>
              <div className="field-grid-2">
                <div className="field-row">
                  <span className="field-header">Columnas</span>
                  <div className="seg-grid seg-grid-4">
                    {[1, 2, 3, 4].map((c) => (
                      <button
                        key={c}
                        type="button"
                        className={`seg-btn ${config.layout.columns === c ? 'active' : ''}`}
                        onClick={() => changeGrid(c, config.layout.rows)}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="field-row">
                  <span className="field-header">Filas</span>
                  <div className="seg-grid seg-grid-4">
                    {[1, 2, 3, 4].map((r) => (
                      <button
                        key={r}
                        type="button"
                        className={`seg-btn ${config.layout.rows === r ? 'active' : ''}`}
                        onClick={() => changeGrid(config.layout.columns, r)}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="field-grid-2" style={{ marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    onUpdateConfig({
                      ...config,
                      layout: {
                        ...config.layout,
                        modules: buildDefaultModules(config.layout.columns, config.layout.rows, 'drawer'),
                      },
                    })
                  }
                >
                  Todos cajones
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    onUpdateConfig({
                      ...config,
                      layout: {
                        ...config.layout,
                        modules: buildDefaultModules(config.layout.columns, config.layout.rows, 'doors_pair'),
                      },
                    })
                  }
                >
                  Todas puertas
                </button>
              </div>
            </section>

            {/* Asymmetric Proportions Section */}
            {(config.layout.columns > 1 || config.layout.rows > 1) && (
              <section className="control-section">
                <div className="section-heading">
                  <span>Proporciones asimétricas</span>
                </div>

                <div className="seg-grid seg-grid-3">
                  <button
                    id="btn-asym-equal"
                    type="button"
                    className="seg-btn"
                    onClick={() => applyAsymmetricPreset('equal')}
                  >
                    Iguales
                  </button>
                  <button
                    id="btn-asym-center"
                    type="button"
                    className="seg-btn"
                    disabled={config.layout.columns < 2}
                    onClick={() => applyAsymmetricPreset('center_wide')}
                  >
                    Centro ancho
                  </button>
                  <button
                    id="btn-asym-top-slim"
                    type="button"
                    className="seg-btn"
                    disabled={config.layout.rows < 2}
                    onClick={() => applyAsymmetricPreset('top_slim')}
                  >
                    Fila 1 fina
                  </button>
                </div>

                {config.layout.columns > 1 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginTop: 2 }}>
                    {layoutM.colWeights.map((w, ci) => (
                      <div key={`colw-${ci}`} className="field-row">
                        <div className="field-header">
                          <label htmlFor={`slider-col-w-${ci}`}>Ancho Columna {ci + 1}</label>
                          <span className="field-value">{Math.round(layoutM.colWidths[ci] * 10) / 10} cm</span>
                        </div>
                        <input
                          id={`slider-col-w-${ci}`}
                          type="range"
                          min="0.4"
                          max="2.4"
                          step="0.05"
                          value={w}
                          onChange={(e) => updateColumnWeight(ci, Number(e.target.value))}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {config.layout.rows > 1 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginTop: 4 }}>
                    {layoutM.rowWeights.map((w, ri) => (
                      <div key={`roww-${ri}`} className="field-row">
                        <div className="field-header">
                          <label htmlFor={`slider-row-h-${ri}`}>Alto Fila {ri + 1}</label>
                          <span className="field-value">{Math.round(layoutM.rowHeights[ri] * 10) / 10} cm</span>
                        </div>
                        <input
                          id={`slider-row-h-${ri}`}
                          type="range"
                          min="0.4"
                          max="2.4"
                          step="0.05"
                          value={w}
                          onChange={(e) => updateRowWeight(ri, Number(e.target.value))}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            <section className="control-section">
              <h2 className="section-heading">
                <span>Elegí un módulo para editar</span>
              </h2>
              <div
                className="module-matrix"
                style={{
                  gridTemplateColumns: matrixColsCss,
                  gridTemplateRows: matrixRowsCss,
                }}
              >
                {Array.from({ length: config.layout.rows }).map((_, r) =>
                  Array.from({ length: config.layout.columns }).map((__, c) => {
                    const m = (config.layout.modules || []).find((x) => x.col === c && x.row === r);
                    if (!m) return null;
                    const typeInfo = MODULE_TYPES.find((t) => t.id === m.type);
                    const isSel = activeModule?.id === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        className={`module-cell ${isSel ? 'selected' : ''}`}
                        onClick={() =>
                          onSelectPart({
                            type: 'module',
                            id: m.id,
                            label: `${typeInfo?.name || 'Módulo'} (Col ${c + 1}, Fila ${r + 1})`,
                          })
                        }
                      >
                        <span>{typeInfo?.short || m.type}</span>
                        <span className="module-cell-sub">
                          {Math.round(layoutM.colWidths[c])}×{Math.round(layoutM.rowHeights[r])} cm
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </section>

            {activeModule && (
              <section className="control-section">
                <h2 className="section-heading">
                  Módulo Col {activeModule.col + 1}, Fila {activeModule.row + 1}
                </h2>
                <div className="seg-grid seg-grid-2">
                  {MODULE_TYPES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`seg-btn ${activeModule.type === t.id ? 'active' : ''}`}
                      onClick={() =>
                        updateModule(activeModule.id, {
                          type: t.id,
                          shelves: t.id === 'drawer' ? 0 : Math.max(1, activeModule.shelves || 1),
                        })
                      }
                    >
                      {t.name}
                    </button>
                  ))}
                </div>

                {activeModule.type !== 'drawer' && (
                  <>
                    <div className="field-row" style={{ marginTop: 6 }}>
                      <div className="field-header">
                        <label htmlFor="slider-mod-shelves">Estantes internos</label>
                        <span className="field-value">{activeModule.shelves || 0}</span>
                      </div>
                      <input
                        id="slider-mod-shelves"
                        type="range"
                        min="0"
                        max="4"
                        step="1"
                        value={activeModule.shelves || 0}
                        onChange={(e) => updateModule(activeModule.id, { shelves: Number(e.target.value) })}
                      />
                    </div>

                    {activeModule.shelves > 0 && (
                      <div className="field-row">
                        <div className="field-header">
                          <label htmlFor="slider-shelf-tilt">Inclinación de estantes</label>
                          <span className="field-value">{activeModule.shelfTilt || 0}°</span>
                        </div>
                        <input
                          id="slider-shelf-tilt"
                          type="range"
                          min="-15"
                          max="15"
                          step="1"
                          value={activeModule.shelfTilt || 0}
                          onChange={(e) => updateModule(activeModule.id, { shelfTilt: Number(e.target.value) })}
                        />
                      </div>
                    )}
                  </>
                )}

                {activeModule.type !== 'open' && !activeModule.type.startsWith('glass_') && (
                  <div className="field-row" style={{ marginTop: 4 }}>
                    <label className="field-header" htmlFor="select-mod-carving">
                      <span>Grabado individual de este frente</span>
                    </label>
                    <select
                      id="select-mod-carving"
                      className="select-input"
                      value={activeModule.carvingOverride || 'inherit'}
                      onChange={(e) =>
                        updateModule(activeModule.id, {
                          carvingOverride: e.target.value === 'inherit' ? null : e.target.value,
                        })
                      }
                    >
                      <option value="inherit">Usar grabado general</option>
                      {CARVING_PATTERNS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </section>
            )}

            {/* Technical Clearances & Joinery Hardware (Luz/Holgura, Superpuesta/Embutida, Correderas) */}
            <section className="control-section">
              <h2 className="section-heading">Holguras y herrajes técnicos</h2>
              {(() => {
                const hwTech = getHardwareTech(config);
                const updateTech = (patch) =>
                  onUpdateConfig({
                    ...config,
                    hardwareTech: { ...hwTech, ...patch },
                  });
                const overlayInfo = DOOR_OVERLAY_MODES.find((o) => o.id === hwTech.doorOverlay);
                return (
                  <>
                    <div className="field-row">
                      <span className="field-header">Montaje de puertas y frentes</span>
                      <div className="seg-grid seg-grid-3">
                        {DOOR_OVERLAY_MODES.map((o) => (
                          <button
                            key={o.id}
                            id={`overlay-${o.id}`}
                            type="button"
                            className={`seg-btn ${hwTech.doorOverlay === o.id ? 'active' : ''}`}
                            onClick={() => updateTech({ doorOverlay: o.id })}
                          >
                            {o.name}
                          </button>
                        ))}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                        {overlayInfo?.hingeType} · {overlayInfo?.desc}
                      </div>
                    </div>

                    <div className="field-row">
                      <label className="field-header" htmlFor="select-slide-type">
                        <span>Tipo de correderas (descuento caja)</span>
                      </label>
                      <select
                        id="select-slide-type"
                        className="select-input"
                        value={hwTech.drawerSlideType}
                        onChange={(e) => updateTech({ drawerSlideType: e.target.value })}
                      >
                        {DRAWER_SLIDE_TYPES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field-row">
                      <div className="field-header">
                        <span>Luz perimetral (holgura)</span>
                        <span className="field-value">{hwTech.revealMm} mm</span>
                      </div>
                      <div className="seg-grid seg-grid-3">
                        {[2, 3, 4].map((mm) => (
                          <button
                            key={mm}
                            type="button"
                            className={`seg-btn ${hwTech.revealMm === mm ? 'active' : ''}`}
                            onClick={() => updateTech({ revealMm: mm })}
                          >
                            {mm} mm
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                );
              })()}
            </section>
          </>
        )}

        {/* ================= TAB 4: GRABADO / TALLADO ================= */}
        {activeTab === 'carving' && (
          <>
            <section className="control-section">
              <h2 className="section-heading">Motivo de grabado y tallado</h2>
              <div className="carving-grid">
                {CARVING_PATTERNS.map((pat) => (
                  <button
                    key={pat.id}
                    id={`carving-${pat.id}`}
                    type="button"
                    className={`carving-card ${config.carving.pattern === pat.id ? 'active' : ''}`}
                    onClick={() => updateCarving({ pattern: pat.id })}
                  >
                    <img
                      src={carvingThumbs[pat.id]}
                      alt={pat.name}
                      className="carving-thumb"
                    />
                    <div className="carving-meta">
                      <span className="carving-name">{pat.name}</span>
                      <span className="carving-desc">{pat.desc}</span>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {config.carving.pattern !== 'none' && (
              <>
                <section className="control-section">
                  <h2 className="section-heading">Relieve, escala y orientación</h2>
                  <div className="field-row">
                    <div className="field-header">
                      <label htmlFor="slider-carv-depth">Profundidad del tallado</label>
                      <span className="field-value">{Math.round(config.carving.depth * 100)}%</span>
                    </div>
                    <input
                      id="slider-carv-depth"
                      type="range"
                      min="0.15"
                      max="1.2"
                      step="0.05"
                      value={config.carving.depth}
                      onChange={(e) => updateCarving({ depth: Number(e.target.value) })}
                    />
                  </div>

                  <div className="field-row">
                    <div className="field-header">
                      <label htmlFor="slider-carv-scale">Escala del dibujo</label>
                      <span className="field-value">{Math.round(config.carving.scale * 100)}%</span>
                    </div>
                    <input
                      id="slider-carv-scale"
                      type="range"
                      min="0.65"
                      max="1.5"
                      step="0.05"
                      value={config.carving.scale}
                      onChange={(e) => updateCarving({ scale: Number(e.target.value) })}
                    />
                  </div>

                  <div className="field-row">
                    <div className="field-header">
                      <label htmlFor="slider-carv-patina">Pátina / sombra en el surco</label>
                      <span className="field-value">{Math.round(config.carving.patina * 100)}%</span>
                    </div>
                    <input
                      id="slider-carv-patina"
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={config.carving.patina}
                      onChange={(e) => updateCarving({ patina: Number(e.target.value) })}
                    />
                  </div>

                  <div className="field-row">
                    <span className="field-header">Orientación del motivo</span>
                    <div className="seg-grid seg-grid-3">
                      {[
                        { deg: 0, label: '0° Vertical' },
                        { deg: 45, label: '45° Diagonal' },
                        { deg: 90, label: '90° Horiz.' },
                      ].map((o) => (
                        <button
                          key={o.deg}
                          type="button"
                          className={`seg-btn ${config.carving.rotation === o.deg ? 'active' : ''}`}
                          onClick={() => updateCarving({ rotation: o.deg })}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                <section className="control-section">
                  <h2 className="section-heading">Superficies talladas</h2>
                  <div className="toggle-row">
                    <span>Aplicar en frentes (puertas y cajones)</span>
                    <button
                      type="button"
                      className={`toggle-switch ${config.carving.applyFronts ? 'on' : ''}`}
                      onClick={() => updateCarving({ applyFronts: !config.carving.applyFronts })}
                      aria-pressed={config.carving.applyFronts}
                    />
                  </div>
                  <div className="toggle-row">
                    <span>Aplicar en paneles laterales</span>
                    <button
                      type="button"
                      className={`toggle-switch ${config.carving.applySides ? 'on' : ''}`}
                      onClick={() => updateCarving({ applySides: !config.carving.applySides })}
                      aria-pressed={config.carving.applySides}
                    />
                  </div>
                  <div className="toggle-row">
                    <span>Aplicar en faldón inferior</span>
                    <button
                      type="button"
                      className={`toggle-switch ${config.carving.applyApron ? 'on' : ''}`}
                      onClick={() => updateCarving({ applyApron: !config.carving.applyApron })}
                      aria-pressed={config.carving.applyApron}
                    />
                  </div>
                </section>
              </>
            )}
          </>
        )}

        {/* ================= TAB 5: TALLER (HERRAMIENTAS, ENSAMBLES Y ALERTAS) ================= */}
        {activeTab === 'taller' && (
          <TallerTab
            config={config}
            pricing={pricing}
            studioMeta={studioMeta}
            onNotify={onNotify}
          />
        )}

        {/* ================= TAB 6: COSTOS, MADERA Y PRESUPUESTO ================= */}
        {activeTab === 'costos' && (
          <CostingTab
            config={config}
            pricing={pricing}
            onChangePricing={onChangePricing}
            studioMeta={studioMeta}
            onNotify={onNotify}
          />
        )}
      </div>
    </aside>
  );
}
