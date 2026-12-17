import React, { useRef } from 'react';
import { X, Save, Trash2, Download, Upload, FolderOpen } from 'lucide-react';
import { getTechnicalSpecs } from '../model/furnitureSchema';

export default function ProjectsDrawer({
  projects,
  currentConfig,
  onSaveCurrent,
  onLoadProject,
  onDeleteProject,
  onDownloadJson,
  onImportJson,
  onClose,
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed?.config?.width && parsed?.config?.legs) {
          onImportJson(parsed);
        }
      } catch {
        // Invalid file handled silently
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Proyectos guardados">
        <div className="modal-header">
          <h2 className="modal-title">Diseños del Taller</h2>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Cerrar panel">
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '12px 16px', display: 'flex', gap: 8, borderBottom: '1px solid var(--border-subtle)' }}>
          <button id="btn-save-project" type="button" className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={onSaveCurrent}>
            <Save size={14} />
            Guardar actual
          </button>
          <button type="button" className="btn btn-secondary btn-sm" title="Exportar archivo JSON" onClick={onDownloadJson}>
            <Download size={14} />
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            title="Importar archivo JSON"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={14} />
          </button>
          <input ref={fileInputRef} type="file" accept=".json" style={{ display: 'none' }} onChange={handleFileChange} />
        </div>

        <div className="project-list">
          {projects.length === 0 ? (
            <div style={{ padding: '24px 8px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: 12.5 }}>
              Todavía no guardaste diseños propios. Guardá tu mueble actual para recuperarlo rápido frente a clientes.
            </div>
          ) : (
            projects.map((prj) => {
              const sp = getTechnicalSpecs(prj.config);
              return (
                <div key={prj.id} className="project-item">
                  <div className="project-item-top">
                    <div>
                      <div className="project-item-name">{prj.name}</div>
                      <div className="project-item-meta">
                        {sp.totalWidth}×{sp.totalHeight}×{sp.totalDepth} cm · {sp.woodName}
                      </div>
                      {prj.clientName && (
                        <div style={{ fontSize: 11, color: 'var(--ink-secondary)', marginTop: 2 }}>
                          Cliente: {prj.clientName}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="project-item-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => onLoadProject(prj)}
                    >
                      <FolderOpen size={13} />
                      Abrir
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      title="Eliminar"
                      onClick={() => onDeleteProject(prj.id)}
                      style={{ color: 'var(--accent-danger)' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="pwa-note">
          <strong>Modo PWA Offline:</strong> tus diseños se guardan localmente en este navegador (y podés respaldarlos en JSON). Más adelante se puede sincronizar con Firestore sin cambiar la app.
        </div>
      </div>
    </div>
  );
}
