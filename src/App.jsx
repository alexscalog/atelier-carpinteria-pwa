import React, { useState, useEffect, useCallback } from 'react';
import {
  FolderOpen,
  Download,
  Eye,
  Ruler,
  Smartphone,
  Sparkles,
  SlidersHorizontal,
  Maximize2,
} from 'lucide-react';
import DemeterLogo from './components/DemeterLogo';
import Viewport3D from './components/Viewport3D';
import PromptBar from './components/PromptBar';
import InspectorPanel from './components/InspectorPanel';
import ExportModal from './components/ExportModal';
import ProjectsDrawer from './components/ProjectsDrawer';
import { FURNITURE_PRESETS, cloneConfig } from './model/furnitureSchema';
import { applyPromptToFurniture } from './engine/promptParser';
import {
  loadStudioMeta,
  saveStudioMeta,
  loadPricingConfig,
  savePricingConfig,
  listSavedProjects,
  saveProject,
  deleteSavedProject,
  downloadProjectJson,
} from './services/storageService';

export default function App() {
  const [config, setConfig] = useState(() => cloneConfig(FURNITURE_PRESETS[0].config));
  const [activePresetId, setActivePresetId] = useState(FURNITURE_PRESETS[0].id);
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);

  const [viewMode, setViewMode] = useState('realistic');
  const [activeTab, setActiveTab] = useState('general');
  const [selectedPart, setSelectedPart] = useState(null);
  const [openAmount, setOpenAmount] = useState(0);
  const [explodeAmount, setExplodeAmount] = useState(0);

  // Interactive 3D carpenter helpers
  const [measureMode, setMeasureMode] = useState(false);
  const [showScaleRef, setShowScaleRef] = useState(false);

  // Mobile responsive navigation controls
  const [mobilePromptOpen, setMobilePromptOpen] = useState(false);
  const [mobileFocus3D, setMobileFocus3D] = useState(false);

  const [promptFeedback, setPromptFeedback] = useState('');
  const [toast, setToast] = useState('');
  const [showExport, setShowExport] = useState(false);
  const [showProjects, setShowProjects] = useState(false);

  const [studioMeta, setStudioMeta] = useState(() => loadStudioMeta());
  const [pricing, setPricing] = useState(() => loadPricingConfig());
  const [savedProjects, setSavedProjects] = useState(() => listSavedProjects());
  const [installPromptEvent, setInstallPromptEvent] = useState(null);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const showToast = useCallback((msg) => {
    setToast(msg);
    window.clearTimeout(window.__atelierToastTimer);
    window.__atelierToastTimer = window.setTimeout(() => setToast(''), 3400);
  }, []);

  const commitConfig = useCallback((nextCfg, clearPreset = true) => {
    setConfig((prev) => {
      setHistory((h) => [...h.slice(-24), cloneConfig(prev)]);
      setFuture([]);
      return nextCfg;
    });
    if (clearPreset) setActivePresetId(null);
  }, []);

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setFuture((f) => [cloneConfig(config), ...f.slice(0, 24)]);
    setHistory((h) => h.slice(0, -1));
    setConfig(previous);
    showToast('Cambio deshecho');
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setHistory((h) => [...h, cloneConfig(config)]);
    setFuture((f) => f.slice(1));
    setConfig(next);
    showToast('Cambio rehecho');
  };

  const handleSelectPreset = (preset) => {
    commitConfig(cloneConfig(preset.config), false);
    setActivePresetId(preset.id);
    setSelectedPart(null);
    setPromptFeedback('');
    showToast(`Estilo cargado: ${preset.label}`);
  };

  const handleSelectPart = (part) => {
    setSelectedPart(part);
    if (!part) return;
    if (part.type === 'legs') setActiveTab('legs');
    else if (part.type === 'module') setActiveTab('modules');
    else if (part.type === 'body' || part.type === 'top') setActiveTab('general');
  };

  const handlePrompt = (promptText) => {
    const { nextConfig, uiActions, changes, matched } = applyPromptToFurniture(promptText, config);
    if (!matched) {
      setPromptFeedback(
        'No reconocí parámetros específicos. Probá indicar madera, patas, medidas en cm, módulos asimétricos o grabado (floral, geométrico, líneas rectas).'
      );
      return;
    }

    commitConfig(nextConfig, true);
    if (uiActions.openAmount !== undefined) setOpenAmount(uiActions.openAmount);
    if (uiActions.viewMode) setViewMode(uiActions.viewMode);
    if (uiActions.explodeAmount !== undefined) setExplodeAmount(uiActions.explodeAmount);

    setPromptFeedback(`Aplicado: ${changes.join(' · ')}`);
  };

  const handleUpdateStudioMeta = (nextMeta) => {
    setStudioMeta(nextMeta);
    saveStudioMeta(nextMeta);
  };

  const handleUpdatePricing = (nextPricing) => {
    setPricing(nextPricing);
    savePricingConfig(nextPricing);
  };

  const handleSaveProject = () => {
    const entry = saveProject({
      name: config.name,
      clientName: studioMeta.clientName,
      config: cloneConfig(config),
    });
    setSavedProjects(listSavedProjects());
    showToast(`Diseño "${entry.name}" guardado localmente`);
  };

  const handleLoadProject = (prj) => {
    commitConfig(cloneConfig(prj.config), true);
    setShowProjects(false);
    setSelectedPart(null);
    showToast(`Diseño cargado: ${prj.name}`);
  };

  const handleDeleteProject = (id) => {
    setSavedProjects(deleteSavedProject(id));
    showToast('Diseño eliminado');
  };

  const handleImportJson = (payload) => {
    commitConfig(cloneConfig(payload.config), true);
    if (payload.meta) {
      handleUpdateStudioMeta({ ...studioMeta, ...payload.meta });
    }
    setShowProjects(false);
    showToast('Archivo de proyecto importado');
  };

  const handleInstallPwa = async () => {
    if (!installPromptEvent) return;
    installPromptEvent.prompt();
    await installPromptEvent.userChoice;
    setInstallPromptEvent(null);
  };

  return (
    <div className={`studio-shell ${mobileFocus3D ? 'mobile-focus-3d' : ''}`}>
      {/* Harmonic Responsive Header (1 clean row on desktop, 2 tidy non-overlapping rows on mobile) */}
      <header className="studio-header">
        <div className="header-primary-row">
          <div className="brand-group">
            <div className="brand-mark" aria-hidden="true">
              <DemeterLogo size={32} />
            </div>
            <div className="brand-text">
              <h1 className="brand-title">{studioMeta.workshopName || 'Atelier Demeter'}</h1>
              <span className="brand-sub">Ebanistería Clásica · Estudio 3D</span>
            </div>
          </div>

          <div className="header-center desktop-mode-switch">
            <div className="mode-switch" role="group" aria-label="Modo de visualización">
              <button
                id="mode-realistic-btn"
                type="button"
                className={`mode-switch-btn ${viewMode === 'realistic' ? 'active' : ''}`}
                onClick={() => setViewMode('realistic')}
              >
                <Eye size={15} />
                <span>Vista Realista</span>
              </button>
              <button
                id="mode-technical-btn"
                type="button"
                className={`mode-switch-btn ${viewMode === 'technical' ? 'active' : ''}`}
                onClick={() => setViewMode('technical')}
              >
                <Ruler size={15} />
                <span>Plano Técnico 3D</span>
              </button>
            </div>
          </div>

          <div className="header-actions">
            {installPromptEvent && (
              <button
                id="btn-install-pwa"
                type="button"
                className="btn btn-ghost"
                onClick={handleInstallPwa}
                title="Instalar como aplicación en este dispositivo"
              >
                <Smartphone size={15} />
                <span className="action-label">Instalar</span>
              </button>
            )}
            <button
              id="btn-open-projects"
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowProjects(true)}
              aria-label="Proyectos guardados"
            >
              <FolderOpen size={15} />
              <span className="action-label">Proyectos</span>
            </button>
            <button
              id="btn-open-export"
              type="button"
              className="btn btn-primary"
              onClick={() => setShowExport(true)}
              aria-label="Exportar vistas y planos"
            >
              <Download size={15} />
              <span className="action-label">Exportar</span>
            </button>
          </div>
        </div>

        {/* Dedicated Clean Mobile Sub-bar (never collides with Atelier Demeter brand!) */}
        <div className="mobile-subbar">
          <div className="mode-switch mobile-mode-switch" role="group" aria-label="Modo 3D móvil">
            <button
              type="button"
              className={`mode-switch-btn ${viewMode === 'realistic' ? 'active' : ''}`}
              onClick={() => setViewMode('realistic')}
            >
              <Eye size={14} />
              <span>Realista</span>
            </button>
            <button
              type="button"
              className={`mode-switch-btn ${viewMode === 'technical' ? 'active' : ''}`}
              onClick={() => setViewMode('technical')}
            >
              <Ruler size={14} />
              <span>Plano 3D</span>
            </button>
          </div>

          <div className="mobile-subbar-actions">
            <button
              id="btn-mobile-prompt"
              type="button"
              className={`btn btn-sm ${mobilePromptOpen ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setMobilePromptOpen((v) => !v)}
            >
              <Sparkles size={13} />
              <span>Prompt</span>
            </button>
            <button
              id="btn-mobile-focus3d"
              type="button"
              className={`btn btn-sm ${mobileFocus3D ? 'btn-brass' : 'btn-secondary'}`}
              onClick={() => setMobileFocus3D((v) => !v)}
            >
              {mobileFocus3D ? <SlidersHorizontal size={13} /> : <Maximize2 size={13} />}
              <span>{mobileFocus3D ? 'Editar' : 'Solo 3D'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="studio-workspace">
        <section className="stage-column" aria-label="Escenario 3D interactivo">
          <PromptBar
            onSubmitPrompt={handlePrompt}
            lastFeedback={promptFeedback}
            onClearFeedback={() => setPromptFeedback('')}
            canUndo={history.length > 0}
            canRedo={future.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            mobileOpen={mobilePromptOpen}
            onCloseMobile={() => setMobilePromptOpen(false)}
          />

          <Viewport3D
            config={config}
            viewMode={viewMode}
            selectedPart={selectedPart}
            onSelectPart={handleSelectPart}
            openAmount={openAmount}
            onChangeOpenAmount={setOpenAmount}
            explodeAmount={explodeAmount}
            onChangeExplodeAmount={setExplodeAmount}
            measureMode={measureMode}
            onToggleMeasureMode={() => setMeasureMode((m) => !m)}
            showScaleRef={showScaleRef}
            onToggleScaleRef={() => setShowScaleRef((s) => !s)}
          />
        </section>

        <InspectorPanel
          config={config}
          activeTab={activeTab}
          onTabChange={(tab) => {
            setActiveTab(tab);
            if (mobileFocus3D) setMobileFocus3D(false);
          }}
          selectedPart={selectedPart}
          onSelectPart={handleSelectPart}
          onUpdateConfig={(nextCfg) => commitConfig(nextCfg, true)}
          onSelectPreset={handleSelectPreset}
          activePresetId={activePresetId}
          pricing={pricing}
          onChangePricing={handleUpdatePricing}
          studioMeta={studioMeta}
          onNotify={showToast}
        />
      </main>

      {showExport && (
        <ExportModal
          config={config}
          studioMeta={studioMeta}
          onChangeStudioMeta={handleUpdateStudioMeta}
          pricing={pricing}
          openAmount={openAmount}
          onClose={() => setShowExport(false)}
          onNotify={showToast}
        />
      )}

      {showProjects && (
        <ProjectsDrawer
          projects={savedProjects}
          currentConfig={config}
          onSaveCurrent={handleSaveProject}
          onLoadProject={handleLoadProject}
          onDeleteProject={handleDeleteProject}
          onDownloadJson={() => {
            downloadProjectJson(config, studioMeta);
            showToast('Respaldo JSON descargado');
          }}
          onImportJson={handleImportJson}
          onClose={() => setShowProjects(false)}
        />
      )}

      {toast && (
        <div className="studio-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
