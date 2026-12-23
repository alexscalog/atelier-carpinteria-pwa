import React, { useMemo, useState } from 'react';
import {
  Wrench,
  Zap,
  Hammer,
  AlertTriangle,
  Info,
  CheckCircle2,
  Printer,
  FileDown,
  Scissors,
} from 'lucide-react';
import { analyzeWorkshopPlan } from '../engine/workshopTools';
import {
  exportWorkshopToolsGuidePNG,
  printWorkshopToolsGuidePDF,
} from '../engine/exporters';
import { print1to1TemplatePDF } from '../engine/templateExporter';

export default function TallerTab({ config, pricing, studioMeta, onNotify }) {
  const [checkedSteps, setCheckedSteps] = useState({});
  const [halfSymmetricApron, setHalfSymmetricApron] = useState(true);

  const plan = useMemo(() => analyzeWorkshopPlan(config, pricing), [config, pricing]);

  const toggleStep = (stepId) => {
    setCheckedSteps((prev) => ({ ...prev, [stepId]: !prev[stepId] }));
  };

  return (
    <>
      {/* Quick Summary Banner + Export Guide */}
      <div className="cost-hero-card">
        <div className="cost-hero-top">
          <span className="cost-hero-label">Guía de Taller del Diseño</span>
          <span className="field-value">
            {plan.powerTools.length} eléct. · {plan.handTools.length} man.
          </span>
        </div>
        <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
          Herramientas, fresas, prensas, ensambles y alertas calculadas según las medidas, patas y tallado actuales.
        </div>
        <div className="field-grid-2" style={{ marginTop: 2 }}>
          <button
            id="btn-export-tools-png"
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              exportWorkshopToolsGuidePNG(config, studioMeta, pricing);
              onNotify('Guía de herramientas y fabricación descargada (PNG).');
            }}
          >
            <FileDown size={13} />
            Hoja PNG
          </button>
          <button
            id="btn-export-tools-pdf"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              printWorkshopToolsGuidePDF(config, studioMeta, pricing);
              onNotify('Guía de taller lista para imprimir o guardar en PDF.');
            }}
          >
            <Printer size={13} />
            Imprimir / PDF
          </button>
        </div>
      </div>

      {/* NEW: 1:1 Real-Scale Printable A4 Templates */}
      <section className="control-section">
        <div className="section-heading">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Scissors size={12} /> Plantillas 1:1 (A4 pegables)
          </span>
          <span>Escala real</span>
        </div>
        <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', lineHeight: 1.4 }}>
          Imprimí al 100% en hojas A4 con cuadrado de control 5×5 cm y cruces de registro para pegar sobre la madera y cortar en sinfín.
        </div>

        <div className="toggle-row">
          <span style={{ fontSize: 12 }}>Faldón en media plantilla simétrica (ahorra 50% papel)</span>
          <button
            type="button"
            className={`toggle-switch ${halfSymmetricApron ? 'on' : ''}`}
            onClick={() => setHalfSymmetricApron((v) => !v)}
            aria-pressed={halfSymmetricApron}
          />
        </div>

        <div className="field-grid-2">
          <button
            id="btn-template-1to1-leg"
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={config.legs.count === 0}
            onClick={() => {
              const res = print1to1TemplatePDF(config, studioMeta, 'leg');
              onNotify(`Plantilla 1:1 de pata generada (${res.pageCount} hoja${res.pageCount > 1 ? 's' : ''} A4).`);
            }}
          >
            <Printer size={13} />
            Pata 1:1 (A4)
          </button>
          <button
            id="btn-template-1to1-apron"
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={config.apronStyle === 'ninguno'}
            onClick={() => {
              const res = print1to1TemplatePDF(config, studioMeta, 'apron', {
                halfSymmetric: halfSymmetricApron,
              });
              onNotify(`Plantilla 1:1 de faldón generada (${res.pageCount} hoja${res.pageCount > 1 ? 's' : ''} A4).`);
            }}
          >
            <Printer size={13} />
            Faldón 1:1 (A4)
          </button>
        </div>
      </section>

      {/* 1. Structural & Carpentry Design Alerts */}
      <section className="control-section">
        <h2 className="section-heading">Revisión técnica del diseño</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {plan.designAlerts.map((al, i) => (
            <div key={i} className={`taller-alert taller-alert-${al.level}`}>
              <div className="taller-alert-icon">
                {al.level === 'warning' ? (
                  <AlertTriangle size={15} />
                ) : al.level === 'ok' ? (
                  <CheckCircle2 size={15} />
                ) : (
                  <Info size={15} />
                )}
              </div>
              <div>
                <div className="taller-alert-title">{al.title}</div>
                <div className="taller-alert-detail">{al.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Required Electric / Power Tools */}
      <section className="control-section">
        <div className="section-heading">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Zap size={12} /> Herramientas eléctricas
          </span>
          <span>{plan.powerTools.length}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {plan.powerTools.map((tool) => (
            <div key={tool.id} className="tool-card">
              <div className="tool-card-top">
                <span className="tool-card-name">{tool.name}</span>
                <span className={`tool-badge tool-badge-${tool.priority}`}>
                  {tool.priority === 'esencial' ? 'Esencial' : 'Recomendada'}
                </span>
              </div>
              <div className="tool-card-reason">{tool.reason}</div>
              <div className="tool-card-spec">{tool.accessories}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Required Hand & Bench Tools */}
      <section className="control-section">
        <div className="section-heading">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Hammer size={12} /> Herramientas manuales y de banco
          </span>
          <span>{plan.handTools.length}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {plan.handTools.map((tool) => (
            <div key={tool.id} className="tool-card">
              <div className="tool-card-top">
                <span className="tool-card-name">{tool.name}</span>
                <span className={`tool-badge tool-badge-${tool.priority}`}>
                  {tool.priority === 'esencial' ? 'Esencial' : 'Recomendada'}
                </span>
              </div>
              <div className="tool-card-reason">{tool.reason}</div>
              <div className="tool-card-spec">{tool.spec}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Recommended Joinery */}
      <section className="control-section">
        <div className="section-heading">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Wrench size={12} /> Ensambles recomendados
          </span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {plan.recommendedJoints.map((j, idx) => (
            <div key={idx} className="joint-row">
              <strong>{j.part}:</strong> <span>{j.joint}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Interactive Fabrication Order Checklist */}
      <section className="control-section">
        <h2 className="section-heading">Orden sugerido de fabricación</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {plan.workflowSteps.map((st) => {
            const done = !!checkedSteps[st.id];
            return (
              <label key={st.id} className={`workflow-step ${done ? 'done' : ''}`}>
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => toggleStep(st.id)}
                />
                <div>
                  <div className="workflow-step-title">{st.title}</div>
                  <div className="workflow-step-detail">{st.detail}</div>
                </div>
              </label>
            );
          })}
        </div>
      </section>
    </>
  );
}
