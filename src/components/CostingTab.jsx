import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, ReceiptText, ChevronDown, ChevronUp, LayoutPanelTop, Printer } from 'lucide-react';
import {
  STANDARD_BOARDS,
  calculateWoodAndQuote,
  formatMoney,
} from '../engine/woodCalculator';
import { optimizeBoardCuts } from '../engine/cutOptimizer';
import {
  exportWorkshopCutlistCSV,
  exportWorkshopCutlistPNG,
  exportClientQuotePNG,
  exportCutOptimizerPNG,
  printCutOptimizerPDF,
} from '../engine/exporters';

const CAT_FILLS = {
  Estructura: '#e9dfd0',
  Tapa: '#dec8ab',
  Frentes: '#d6be9c',
  Estantes: '#ede4d5',
  'Interiores (Cajones)': '#dfe5dc',
};

export default function CostingTab({
  config,
  pricing,
  onChangePricing,
  studioMeta,
  onNotify,
}) {
  const [showFullCutlist, setShowFullCutlist] = useState(false);
  const [showPriceInputs, setShowPriceInputs] = useState(true);
  const [respectGrain, setRespectGrain] = useState(true);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);

  const calc = useMemo(() => calculateWoodAndQuote(config, pricing), [config, pricing]);
  const cutOpt = useMemo(
    () => optimizeBoardCuts(calc.parts, calc.summary.boardSpec, { respectGrain, kerfCm: 0.3 }),
    [calc.parts, calc.summary.boardSpec, respectGrain]
  );

  const cur = calc.quote.currency;
  const activeSheet = cutOpt.sheets[Math.min(activeSheetIdx, Math.max(0, cutOpt.sheets.length - 1))];

  const setField = (key, value) => {
    onChangePricing({ ...pricing, [key]: value });
  };

  const handleNum = (key, raw) => {
    const val = raw === '' ? 0 : Math.max(0, Number(raw));
    setField(key, Number.isFinite(val) ? val : 0);
  };

  return (
    <>
      {/* 1. Price & Wood Summary Hero */}
      <div className="cost-hero-card">
        <div className="cost-hero-top">
          <span className="cost-hero-label">Precio sugerido cliente</span>
          <span className="field-value">+{calc.quote.marginPct}% margen</span>
        </div>
        <div className="cost-hero-price" id="quote-final-price">
          {formatMoney(calc.quote.clientFinalPrice, cur)}
        </div>
        <div className="cost-kpi-row">
          <div className="cost-kpi">
            <span className="cost-kpi-val">{calc.summary.bdFtTotalGross} p²</span>
            <span className="cost-kpi-lbl">Madera c/merma</span>
          </div>
          <div className="cost-kpi">
            <span className="cost-kpi-val">{cutOpt.boardCount} pl.</span>
            <span className="cost-kpi-lbl">Uso {cutOpt.efficiencyPct}%</span>
          </div>
          <div className="cost-kpi">
            <span className="cost-kpi-val">{formatMoney(calc.quote.totalWorkshopCost, cur)}</span>
            <span className="cost-kpi-lbl">Costo taller</span>
          </div>
        </div>
        <div className="field-grid-2" style={{ marginTop: 2 }}>
          <button
            id="btn-quick-quote-png"
            type="button"
            className="btn btn-primary btn-sm"
            onClick={async () => {
              await exportClientQuotePNG(config, studioMeta, pricing);
              onNotify('Presupuesto para cliente descargado (PNG HD).');
            }}
          >
            <ReceiptText size={13} />
            Presupuesto
          </button>
          <button
            id="btn-quick-cutlist-png"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              exportWorkshopCutlistPNG(config, studioMeta, pricing, { includeInternalCost: true });
              onNotify('Hoja de despiece y madera descargada.');
            }}
          >
            <FileSpreadsheet size={13} />
            Hoja Despiece
          </button>
        </div>
      </div>

      {/* 2. Interactive 2D Sheet Cut Optimizer */}
      <section className="control-section">
        <div className="section-heading">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <LayoutPanelTop size={12} /> Optimizador 2D de cortes
          </span>
          <span>{cutOpt.boardCount} placa{cutOpt.boardCount > 1 ? 's' : ''}</span>
        </div>

        <div className="toggle-row">
          <span style={{ fontSize: 12 }}>Respetar sentido de veta (sierra 3 mm)</span>
          <button
            id="toggle-respect-grain"
            type="button"
            className={`toggle-switch ${respectGrain ? 'on' : ''}`}
            onClick={() => setRespectGrain((g) => !g)}
            aria-pressed={respectGrain}
          />
        </div>

        {cutOpt.sheets.length > 1 && (
          <div className="seg-grid seg-grid-4">
            {cutOpt.sheets.map((s, idx) => (
              <button
                key={s.index}
                type="button"
                className={`seg-btn ${activeSheet?.index === s.index ? 'active' : ''}`}
                onClick={() => setActiveSheetIdx(idx)}
              >
                Placa {s.index}
              </button>
            ))}
          </div>
        )}

        {activeSheet && (
          <div className="cutopt-preview-box">
            <div className="cutopt-meta-bar">
              <span>
                Placa #{activeSheet.index} ({activeSheet.lengthCm}×{activeSheet.widthCm} cm)
              </span>
              <strong>
                {activeSheet.placements.length} piezas · {activeSheet.efficiencyPct}% uso
              </strong>
            </div>
            <svg
              viewBox={`0 0 ${activeSheet.lengthCm} ${activeSheet.widthCm}`}
              className="cutopt-svg"
              role="img"
              aria-label={`Diagrama de corte placa ${activeSheet.index}`}
            >
              <defs>
                {activeSheet.placements.map((p, idx) => (
                  <clipPath key={`cp-${idx}`} id={`cut-clip-${activeSheet.index}-${idx}`}>
                    <rect x={p.x + 1} y={p.y + 1} width={Math.max(0, p.w - 2)} height={Math.max(0, p.h - 2)} />
                  </clipPath>
                ))}
              </defs>
              <rect
                x="0"
                y="0"
                width={activeSheet.lengthCm}
                height={activeSheet.widthCm}
                fill="#f4f0e8"
                stroke="#221c16"
                strokeWidth="1.8"
              />
              {activeSheet.placements.map((p, idx) => (
                <g key={p.id}>
                  <rect
                    x={p.x}
                    y={p.y}
                    width={p.w}
                    height={p.h}
                    fill={CAT_FILLS[p.category] || '#e6dac8'}
                    stroke="#4e3424"
                    strokeWidth="0.9"
                  />
                  <g clipPath={`url(#cut-clip-${activeSheet.index}-${idx})`}>
                    {p.w >= 24 && p.h >= 12 && (
                      <text
                        x={p.x + 2.5}
                        y={p.y + 8.5}
                        fontSize="6.1"
                        fontFamily="monospace"
                        fill="#221c16"
                        fontWeight="600"
                      >
                        {p.shortLabel}
                      </text>
                    )}
                    {p.w >= 24 && p.h >= 21 && (
                      <text
                        x={p.x + 2.5}
                        y={p.y + 16.5}
                        fontSize="5.6"
                        fontFamily="monospace"
                        fill="#5c3a21"
                      >
                        {p.w}×{p.h}
                      </text>
                    )}
                  </g>
                </g>
              ))}
            </svg>
            <div className="field-grid-2" style={{ marginTop: 8 }}>
              <button
                id="btn-export-cutopt-png"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  exportCutOptimizerPNG(config, studioMeta, pricing, { respectGrain });
                  onNotify('Diagrama de cortes 2D descargado (PNG).');
                }}
              >
                Diagrama PNG
              </button>
              <button
                id="btn-export-cutopt-pdf"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  printCutOptimizerPDF(config, studioMeta, pricing, { respectGrain });
                  onNotify('Diagrama 2D listo para imprimir / PDF.');
                }}
              >
                <Printer size={13} />
                Imprimir / PDF
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 3. Calculation Mode, Currency & Waste */}
      <section className="control-section">
        <h2 className="section-heading">Modalidad de madera y merma</h2>
        <div className="seg-grid seg-grid-3">
          {[
            { id: 'maciza', label: 'Maciza (p²)' },
            { id: 'mixta', label: 'Mixta' },
            { id: 'placa', label: 'Placas (m²)' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              className={`seg-btn ${pricing.materialMode === m.id ? 'active' : ''}`}
              onClick={() => setField('materialMode', m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="field-grid-2">
          <div className="field-row">
            <span className="field-header">Moneda</span>
            <div className="seg-grid seg-grid-2">
              {['ARS', 'USD'].map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`seg-btn ${pricing.currency === c ? 'active' : ''}`}
                  onClick={() => setField('currency', c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="field-row">
            <label className="field-header" htmlFor="select-board-size">
              <span>Placa estándar</span>
            </label>
            <select
              id="select-board-size"
              className="select-input"
              value={pricing.boardPreset}
              onChange={(e) => setField('boardPreset', e.target.value)}
            >
              {STANDARD_BOARDS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.width}×{b.length} cm
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field-row">
          <div className="field-header">
            <label htmlFor="slider-waste">Merma / desperdicio de corte y cepillado</label>
            <span className="field-value">{pricing.wastePct}%</span>
          </div>
          <input
            id="slider-waste"
            type="range"
            min="5"
            max="35"
            step="1"
            value={pricing.wastePct}
            onChange={(e) => setField('wastePct', Number(e.target.value))}
          />
        </div>
      </section>

      {/* 4. Wood Summary by Thickness */}
      <section className="control-section">
        <div className="section-heading">
          <span>Madera por grosor y escuadría</span>
          <span>{calc.summary.totalPieces} piezas</span>
        </div>

        <table className="cutlist-table" aria-label="Resumen de madera por grosor">
          <thead>
            <tr>
              <th>Material / Uso</th>
              <th>Esp. / Bruto</th>
              <th>m²</th>
              <th>p² c/m</th>
            </tr>
          </thead>
          <tbody>
            {calc.groupsByThickness.map((g) => (
              <tr key={g.key}>
                <td>
                  <div style={{ fontWeight: 600 }}>
                    {g.woodName}
                    {g.isSolidPost ? ' (Patas)' : ''}
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>{g.pieceCount} piezas</div>
                </td>
                <td className="cutlist-mono">
                  {g.thicknessCm} cm
                  <div style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{g.roughLabel}</div>
                </td>
                <td className="cutlist-mono">{g.areaM2Gross}</td>
                <td className="cutlist-mono" style={{ color: 'var(--accent-walnut)', fontWeight: 600 }}>
                  {g.bdFtGross}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <button
          id="btn-toggle-cutlist"
          type="button"
          className="btn btn-secondary btn-sm"
          style={{ width: '100%' }}
          onClick={() => setShowFullCutlist((s) => !s)}
        >
          {showFullCutlist ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          {showFullCutlist ? 'Ocultar lista pieza por pieza' : `Ver despiece completo (${calc.parts.length} ítems)`}
        </button>

        {showFullCutlist && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <table className="cutlist-table" aria-label="Despiece detallado pieza por pieza">
              <thead>
                <tr>
                  <th>Pieza</th>
                  <th>Cant</th>
                  <th>L×A×e (cm)</th>
                  <th>p²</th>
                </tr>
              </thead>
              <tbody>
                {calc.parts.map((p, idx) => (
                  <tr key={idx}>
                    <td>{p.name}</td>
                    <td className="cutlist-mono">{p.qty}</td>
                    <td className="cutlist-mono">
                      {p.lengthCm}×{p.widthCm}×{p.thicknessCm}
                    </td>
                    <td className="cutlist-mono">{p.bdFtNet}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                exportWorkshopCutlistCSV(config, pricing);
                onNotify('Despiece CSV descargado para Excel.');
              }}
            >
              Descargar lista completa en CSV (Excel)
            </button>
          </div>
        )}
      </section>

      {/* 5. Hardware, Glass & Finishing Auto-Count */}
      <section className="control-section">
        <h2 className="section-heading">Herrajes, vidrio y lustre</h2>
        <div className="cost-breakdown-line">
          <span>Correderas ({calc.hardware.slideLengthCm} cm)</span>
          <strong>{calc.hardware.drawerCount} pares</strong>
        </div>
        <div className="cost-breakdown-line">
          <span>Bisagras cazoleta</span>
          <strong>{calc.hardware.totalHinges} u.</strong>
        </div>
        <div className="cost-breakdown-line">
          <span>Tiradores / herrajes</span>
          <strong>{calc.hardware.totalHandles} u.</strong>
        </div>
        {calc.hardware.glassAreaM2 > 0 && (
          <div className="cost-breakdown-line">
            <span>Vidrio (puertas vidriadas)</span>
            <strong>{calc.hardware.glassAreaM2} m²</strong>
          </div>
        )}
        <div className="cost-breakdown-line">
          <span>Lustre / laca ({calc.hardware.finishAreaM2} m² est.)</span>
          <strong>{calc.hardware.finishLiters} L</strong>
        </div>
      </section>

      {/* 6. Editable Workshop Pricing & Margin */}
      <section className="control-section">
        <div className="section-heading">
          <span>Costos del taller y presupuesto</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ height: 22, padding: '0 6px', fontSize: 11 }}
            onClick={() => setShowPriceInputs((s) => !s)}
          >
            {showPriceInputs ? 'Ocultar' : 'Editar precios'}
          </button>
        </div>

        <div>
          <div className="cost-breakdown-line">
            <span>Madera y placas</span>
            <strong>{formatMoney(calc.quote.woodCost, cur)}</strong>
          </div>
          <div className="cost-breakdown-line">
            <span>Herrajes + vidrio + lustre</span>
            <strong>
              {formatMoney(calc.quote.hardwareCost + calc.quote.glassCost + calc.quote.finishCost, cur)}
            </strong>
          </div>
          <div className="cost-breakdown-line">
            <span>Mano de obra ({calc.quote.laborHours} hs)</span>
            <strong>{formatMoney(calc.quote.laborCost, cur)}</strong>
          </div>
          <div className="cost-breakdown-line cost-breakdown-total">
            <span>Costo interno total</span>
            <strong>{formatMoney(calc.quote.totalWorkshopCost, cur)}</strong>
          </div>
          <div className="cost-breakdown-line">
            <span>Ganancia estimada ({calc.quote.marginPct}%)</span>
            <strong style={{ color: 'var(--accent-sage)' }}>
              +{formatMoney(calc.quote.marginAmount, cur)}
            </strong>
          </div>
        </div>

        {showPriceInputs && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 6 }}>
            <div className="field-grid-2">
              <div className="field-row">
                <label className="field-header" htmlFor="price-bdft-body">
                  <span>Precio p² cuerpo</span>
                </label>
                <input
                  id="price-bdft-body"
                  type="number"
                  className="num-input"
                  value={pricing.pricePerBdFtBody}
                  onChange={(e) => handleNum('pricePerBdFtBody', e.target.value)}
                />
              </div>
              <div className="field-row">
                <label className="field-header" htmlFor="price-bdft-legs">
                  <span>Precio p² patas/tapa</span>
                </label>
                <input
                  id="price-bdft-legs"
                  type="number"
                  className="num-input"
                  value={pricing.pricePerBdFtLegs}
                  onChange={(e) => {
                    const val = e.target.value === '' ? 0 : Math.max(0, Number(e.target.value));
                    onChangePricing({ ...pricing, pricePerBdFtLegs: val, pricePerBdFtTop: val });
                  }}
                />
              </div>
            </div>

            {pricing.materialMode !== 'maciza' && (
              <div className="field-grid-2">
                <div className="field-row">
                  <label className="field-header" htmlFor="price-board-body">
                    <span>Precio placa cuerpo</span>
                  </label>
                  <input
                    id="price-board-body"
                    type="number"
                    className="num-input"
                    value={pricing.pricePerBoardBody}
                    onChange={(e) => handleNum('pricePerBoardBody', e.target.value)}
                  />
                </div>
                <div className="field-row">
                  <label className="field-header" htmlFor="price-board-back">
                    <span>Precio placa fondo</span>
                  </label>
                  <input
                    id="price-board-back"
                    type="number"
                    className="num-input"
                    value={pricing.pricePerBoardBack}
                    onChange={(e) => handleNum('pricePerBoardBack', e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="field-grid-2">
              <div className="field-row">
                <label className="field-header" htmlFor="price-slide">
                  <span>Par correderas</span>
                </label>
                <input
                  id="price-slide"
                  type="number"
                  className="num-input"
                  value={pricing.pricePerDrawerSlidePair}
                  onChange={(e) => handleNum('pricePerDrawerSlidePair', e.target.value)}
                />
              </div>
              <div className="field-row">
                <label className="field-header" htmlFor="price-handle">
                  <span>Tirador c/u</span>
                </label>
                <input
                  id="price-handle"
                  type="number"
                  className="num-input"
                  value={pricing.pricePerHandle}
                  onChange={(e) => handleNum('pricePerHandle', e.target.value)}
                />
              </div>
            </div>

            <div className="field-grid-2">
              <div className="field-row">
                <label className="field-header" htmlFor="price-hour">
                  <span>Valor hora taller</span>
                </label>
                <input
                  id="price-hour"
                  type="number"
                  className="num-input"
                  value={pricing.hourlyRate}
                  onChange={(e) => handleNum('hourlyRate', e.target.value)}
                />
              </div>
              <div className="field-row">
                <label className="field-header" htmlFor="labor-hours-input">
                  <span>Horas (auto: {calc.quote.autoLaborHours})</span>
                </label>
                <input
                  id="labor-hours-input"
                  type="number"
                  step="0.5"
                  className="num-input"
                  placeholder={`${calc.quote.autoLaborHours}`}
                  value={pricing.laborHoursOverride ?? ''}
                  onChange={(e) =>
                    setField('laborHoursOverride', e.target.value === '' ? null : Math.max(0, Number(e.target.value)))
                  }
                />
              </div>
            </div>

            <div className="field-row">
              <div className="field-header">
                <label htmlFor="slider-margin">Margen comercial</label>
                <span className="field-value">{pricing.marginPct}%</span>
              </div>
              <input
                id="slider-margin"
                type="range"
                min="0"
                max="100"
                step="5"
                value={pricing.marginPct}
                onChange={(e) => setField('marginPct', Number(e.target.value))}
              />
            </div>

            <div className="field-grid-2">
              <div className="field-row">
                <label className="field-header" htmlFor="deposit-pct">
                  <span>Seña (%)</span>
                </label>
                <input
                  id="deposit-pct"
                  type="number"
                  min="0"
                  max="100"
                  className="num-input"
                  value={pricing.depositPct}
                  onChange={(e) => handleNum('depositPct', e.target.value)}
                />
              </div>
              <div className="field-row">
                <label className="field-header" htmlFor="delivery-days">
                  <span>Entrega (días)</span>
                </label>
                <input
                  id="delivery-days"
                  type="number"
                  min="1"
                  className="num-input"
                  value={pricing.deliveryDays}
                  onChange={(e) => handleNum('deliveryDays', e.target.value)}
                />
              </div>
            </div>

            <div className="field-row">
              <label className="field-header" htmlFor="quote-notes-input">
                <span>Notas del presupuesto</span>
              </label>
              <textarea
                id="quote-notes-input"
                className="textarea-input"
                value={pricing.quoteNotes}
                onChange={(e) => setField('quoteNotes', e.target.value)}
              />
            </div>
          </div>
        )}
      </section>
    </>
  );
}
