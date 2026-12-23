import React, { useState } from 'react';
import {
  X,
  Camera,
  Images,
  Ruler,
  Printer,
  Loader2,
  ReceiptText,
  FileSpreadsheet,
  Hammer,
  LayoutPanelTop,
  Scissors,
} from 'lucide-react';
import {
  exportRealisticSingleView,
  exportRealisticPresentationBoard,
  exportTechnicalBlueprintPNG,
  printTechnicalBlueprintPDF,
  exportWorkshopCutlistPNG,
  printWorkshopCutlistPDF,
  exportWorkshopCutlistCSV,
  exportClientQuotePNG,
  printClientQuotePDF,
  exportWorkshopToolsGuidePNG,
  printWorkshopToolsGuidePDF,
  exportCutOptimizerPNG,
  printCutOptimizerPDF,
} from '../engine/exporters';
import { print1to1TemplatePDF } from '../engine/templateExporter';

export default function ExportModal({
  config,
  studioMeta,
  onChangeStudioMeta,
  pricing,
  openAmount,
  onClose,
  onNotify,
}) {
  const [busyKey, setBusyKey] = useState(null);
  const [explodeBlueprint, setExplodeBlueprint] = useState(false);
  const [includeInternalCost, setIncludeInternalCost] = useState(true);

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
      <div className="modal-card" style={{ maxWidth: 620 }}>
        <div className="modal-header">
          <h2 id="export-modal-title" className="modal-title">
            Exportar Vistas, Planos y Presupuesto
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
            <div className="field-grid-2">
              <div className="field-row">
                <label className="field-header" htmlFor="meta-contact">
                  <span>Contacto del taller</span>
                </label>
                <input
                  id="meta-contact"
                  type="text"
                  className="text-input"
                  value={studioMeta.workshopContact || ''}
                  onChange={(e) => onChangeStudioMeta({ ...studioMeta, workshopContact: e.target.value })}
                />
              </div>
              <div className="field-row">
                <label className="field-header" htmlFor="meta-code">
                  <span>Código proyecto</span>
                </label>
                <input
                  id="meta-code"
                  type="text"
                  className="text-input"
                  value={studioMeta.projectCode || 'PRJ-001'}
                  onChange={(e) => onChangeStudioMeta({ ...studioMeta, projectCode: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* 1. Realistic Render Views */}
          <div className="export-option-card">
            <div className="export-option-info">
              <h3>1. Vistas Realistas para Cliente</h3>
              <p>
                Imágenes en alta definición para enviar por WhatsApp. La lámina de 4 vistas genera
                automáticamente perspectiva 3/4, frente, detalle de tallado e interior abierto.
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
                {busyKey === 'single' ? <Loader2 size={14} className="spin" /> : <Camera size={14} />}
                Vista Única HD
              </button>
            </div>
          </div>

          {/* 2. 3D Technical Blueprints */}
          <div className="export-option-card">
            <div className="export-option-info">
              <h3>2. Planos Técnicos 3D + Vistas Acotadas</h3>
              <p>
                Lámina técnica A4 horizontal con perspectiva isométrica 3D CAD, alzado frontal, perfil
                lateral y planta superior acotados (incluye módulos asimétricos).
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
                Usar vista isométrica 3D explotada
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
                {busyKey === 'bp-png' ? <Loader2 size={14} className="spin" /> : <Ruler size={14} />}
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
                {busyKey === 'bp-pdf' ? <Loader2 size={14} className="spin" /> : <Printer size={14} />}
                Imprimir / PDF
              </button>
            </div>
          </div>

          {/* 3. Formal Client Quote (NO internal costs) */}
          <div className="export-option-card">
            <div className="export-option-info">
              <h3>3. Presupuesto Formal para Cliente</h3>
              <p>
                Hoja A4 lista para enviar con foto realista 3D, especificaciones, precio final, seña y
                plazo de entrega. No muestra tus costos internos ni margen.
              </p>
            </div>
            <div className="export-option-actions">
              <button
                id="btn-export-quote-png"
                type="button"
                className="btn btn-primary btn-sm"
                disabled={busyKey !== null}
                onClick={() =>
                  runExport(
                    'q-png',
                    () => exportClientQuotePNG(config, studioMeta, pricing),
                    'Presupuesto para cliente descargado (PNG HD).'
                  )
                }
              >
                {busyKey === 'q-png' ? <Loader2 size={14} className="spin" /> : <ReceiptText size={14} />}
                Descargar PNG
              </button>
              <button
                id="btn-export-quote-pdf"
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busyKey !== null}
                onClick={() =>
                  runExport(
                    'q-pdf',
                    () => printClientQuotePDF(config, studioMeta, pricing),
                    'Presupuesto listo para guardar como PDF A4.'
                  )
                }
              >
                {busyKey === 'q-pdf' ? <Loader2 size={14} className="spin" /> : <Printer size={14} />}
                Imprimir / PDF
              </button>
            </div>
          </div>

          {/* 4. Workshop Cutlist & Wood Purchase Sheet */}
          <div className="export-option-card">
            <div className="export-option-info">
              <h3>4. Hoja de Despiece y Madera (Uso Taller)</h3>
              <p>
                Lista completa de cortes por grosor y escuadría (pies tablares, m², placas estándar),
                herrajes y lustre estimado.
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
                  checked={includeInternalCost}
                  onChange={(e) => setIncludeInternalCost(e.target.checked)}
                />
                Incluir cuadro de costos internos y margen
              </label>
            </div>
            <div className="export-option-actions">
              <button
                id="btn-export-cutlist-png"
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busyKey !== null}
                onClick={() =>
                  runExport(
                    'cut-png',
                    () => exportWorkshopCutlistPNG(config, studioMeta, pricing, { includeInternalCost }),
                    'Hoja de despiece y madera descargada (PNG).'
                  )
                }
              >
                <FileSpreadsheet size={14} />
                Hoja PNG
              </button>
              <button
                id="btn-export-cutlist-pdf"
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busyKey !== null}
                onClick={() =>
                  runExport(
                    'cut-pdf',
                    () => printWorkshopCutlistPDF(config, studioMeta, pricing, { includeInternalCost }),
                    'Hoja de despiece lista para imprimir / PDF.'
                  )
                }
              >
                <Printer size={14} />
                PDF / Imprimir
              </button>
              <button
                id="btn-export-cutlist-csv"
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={busyKey !== null}
                onClick={() => {
                  exportWorkshopCutlistCSV(config, pricing);
                  onNotify('Lista de cortes exportada a CSV (Excel).');
                }}
              >
                CSV (Excel)
              </button>
            </div>
          </div>

          {/* 5. Workshop Tools & Fabrication Guide */}
          <div className="export-option-card">
            <div className="export-option-info">
              <h3>5. Guía de Herramientas y Fabricación (Taller)</h3>
              <p>
                Listado automático de herramientas eléctricas, fresas, herramientas manuales, largo de prensas,
                ensambles recomendados, alertas técnicas y orden de armado.
              </p>
            </div>
            <div className="export-option-actions">
              <button
                id="btn-export-tools-modal-png"
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busyKey !== null}
                onClick={() =>
                  runExport(
                    'tools-png',
                    () => exportWorkshopToolsGuidePNG(config, studioMeta, pricing),
                    'Guía de herramientas y taller descargada (PNG).'
                  )
                }
              >
                <Hammer size={14} />
                Hoja PNG
              </button>
              <button
                id="btn-export-tools-modal-pdf"
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busyKey !== null}
                onClick={() =>
                  runExport(
                    'tools-pdf',
                    () => printWorkshopToolsGuidePDF(config, studioMeta, pricing),
                    'Guía de taller lista para imprimir o guardar PDF.'
                  )
                }
              >
                <Printer size={14} />
                Imprimir / PDF
              </button>
            </div>
          </div>

          {/* 6. 2D Sheet Cut Optimizer Diagram */}
          <div className="export-option-card">
            <div className="export-option-info">
              <h3>6. Diagrama de Cortes 2D en Placa</h3>
              <p>
                Acomoda visualmente todas las tablas sobre placas estándar ({pricing.boardPreset} cm, sierra 3 mm)
                para minimizar desperdicio en la escuadradora.
              </p>
            </div>
            <div className="export-option-actions">
              <button
                id="btn-export-modal-cutopt-png"
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busyKey !== null}
                onClick={() =>
                  runExport(
                    'cutopt-png',
                    () => exportCutOptimizerPNG(config, studioMeta, pricing, { respectGrain: true }),
                    'Diagrama de cortes 2D descargado (PNG).'
                  )
                }
              >
                <LayoutPanelTop size={14} />
                Diagrama PNG
              </button>
              <button
                id="btn-export-modal-cutopt-pdf"
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busyKey !== null}
                onClick={() =>
                  runExport(
                    'cutopt-pdf',
                    () => printCutOptimizerPDF(config, studioMeta, pricing, { respectGrain: true }),
                    'Diagrama de cortes 2D listo para imprimir / PDF.'
                  )
                }
              >
                <Printer size={14} />
                Imprimir / PDF
              </button>
            </div>
          </div>

          {/* 7. 1:1 Real-Scale Printable A4 Templates */}
          <div className="export-option-card">
            <div className="export-option-info">
              <h3>7. Plantillas Imprimibles 1:1 (Hojas A4)</h3>
              <p>
                Siluetas en tamaño real con cuadrado de verificación 5×5 cm y cruces de registro para
                pegar sobre la madera y cortar en sierra sinfín.
              </p>
            </div>
            <div className="export-option-actions">
              <button
                id="btn-export-modal-tpl-leg"
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busyKey !== null || config.legs.count === 0}
                onClick={() => {
                  const res = print1to1TemplatePDF(config, studioMeta, 'leg');
                  onNotify(`Plantilla 1:1 de pata lista (${res.pageCount} hoja${res.pageCount > 1 ? 's' : ''} A4).`);
                }}
              >
                <Scissors size={14} />
                Pata 1:1 (A4)
              </button>
              <button
                id="btn-export-modal-tpl-apron"
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busyKey !== null || config.apronStyle === 'ninguno'}
                onClick={() => {
                  const res = print1to1TemplatePDF(config, studioMeta, 'apron', { halfSymmetric: true });
                  onNotify(`Plantilla 1:1 de faldón lista (${res.pageCount} hoja${res.pageCount > 1 ? 's' : ''} A4).`);
                }}
              >
                <Scissors size={14} />
                Faldón 1:1 (A4)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
