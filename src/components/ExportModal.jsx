import React, { useState } from 'react';
import { X, Camera, Images, Ruler, Printer, Loader2 } from 'lucide-react';
import {
  exportRealisticSingleView,
  exportRealisticPresentationBoard,
  exportTechnicalBlueprintPNG,
  printTechnicalBlueprintPDF,
} from '../engine/exporters';

export default function ExportModal({
  config,
  studioMeta,
  onChangeStudioMeta,
  openAmount,
  onClose,
  onNotify,
}) {
  const [busyKey, setBusyKey] = useState(null);
  const [explodeBlueprint, setExplodeBlueprint] = useState(false);

  const runExport = async (key, fn, successMsg) => {
    setBusyKey(key);
    try {
      await fn();
      onNotify(successMsg);
    } catch (err) {
      console.error(err);
      onNotify('Ocurrió un error al generar la exportación.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="export-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="export-modal-title" className="modal-title">
            Exportar Vistas y Planos 3D
          </h2>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Workshop Rótulo Fields */}
          <div className="control-section" style={{ paddingBottom: 14 }}>
            <h3 className="section-heading">Rótulo del taller y cliente</h3>
            <div className="field-grid-2">
              <div className="field-row">
                <label className="field-header" htmlFor="meta-workshop">
                  <span>Nombre del taller</span>
                </label>
                <input
                  id="meta-workshop"
                  type="text"
                  className="text-input"
                  value={studioMeta.workshopName}
                  onChange={(e) => onChangeStudioMeta({ ...studioMeta, workshopName: e.target.value })}
                />
              </div>
              <div className="field-row">
                <label className="field-header" htmlFor="meta-client">
                  <span>Cliente</span>
                </label>
                <input
                  id="meta-client"
                  type="text"
                  className="text-input"
                  value={studioMeta.clientName}
                  onChange={(e) => onChangeStudioMeta({ ...studioMeta, clientName: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* 1. Realistic Render Views */}
          <div className="export-option-card">
            <div className="export-option-info">
              <h3>Vistas Realistas para Cliente</h3>
              <p>
                Imágenes en alta definición listas para enviar por WhatsApp o incluir en un presupuesto.
                El pack de presentación arma automáticamente 4 ángulos (3/4, frente, detalle de tallado y vista abierta).
              </p>
            </div>
            <div className="export-option-actions">
              <button
                id="btn-export-board"
                type="button"
                className="btn btn-primary btn-sm"
                disabled={busyKey !== null}
                onClick={() =>
                  runExport(
                    'board',
                    () => exportRealisticPresentationBoard(config, studioMeta),
                    'Lámina de 4 vistas realistas descargada (PNG HD).'
                  )
                }
              >
                {busyKey === 'board' ? <Loader2 size={14} className="spin" /> : <Images size={14} />}
                Lámina 4 Vistas
              </button>
              <button
                id="btn-export-single"
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busyKey !== null}
                onClick={() =>
                  runExport(
                    'single',
                    () => exportRealisticSingleView(config, studioMeta, { openAmount }),
                    'Vista realista HD descargada (PNG).'
                  )
                }
              >
                {busyKey === 'single' ? <Loader2 size={14} /> : <Camera size={14} />}
                Vista Única HD
              </button>
            </div>
          </div>

          {/* 2. 3D Technical Blueprints */}
          <div className="export-option-card">
            <div className="export-option-info">
              <h3>Planos Técnicos 3D + Vistas Acotadas</h3>
              <p>
                Lámina técnica A4 horizontal con perspectiva isométrica 3D en líneas CAD, alzado frontal,
                perfil lateral y planta superior acotados en cm, más cuadro de especificaciones del taller.
              </p>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  marginTop: 8,
                  fontSize: 12,
                  color: 'var(--ink-primary)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={explodeBlueprint}
                  onChange={(e) => setExplodeBlueprint(e.target.checked)}
                />
                Usar vista isométrica 3D explotada (despiece separado)
              </label>
            </div>
            <div className="export-option-actions">
              <button
                id="btn-export-blueprint-png"
                type="button"
                className="btn btn-brass btn-sm"
                disabled={busyKey !== null}
                onClick={() =>
                  runExport(
                    'bp-png',
                    () =>
                      exportTechnicalBlueprintPNG(config, studioMeta, {
                        explodeAmount: explodeBlueprint ? 0.65 : 0,
                      }),
                    'Plano técnico 3D descargado en alta resolución.'
                  )
                }
              >
                {busyKey === 'bp-png' ? <Loader2 size={14} /> : <Ruler size={14} />}
                Descargar PNG
              </button>
              <button
                id="btn-export-blueprint-pdf"
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busyKey !== null}
                onClick={() =>
                  runExport(
                    'bp-pdf',
                    () =>
                      printTechnicalBlueprintPDF(config, studioMeta, {
                        explodeAmount: explodeBlueprint ? 0.65 : 0,
                      }),
                    'Vista lista para imprimir o guardar como PDF A4.'
                  )
                }
              >
                {busyKey === 'bp-pdf' ? <Loader2 size={14} /> : <Printer size={14} />}
                Imprimir / PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
