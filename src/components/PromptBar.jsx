import React, { useState } from 'react';
import { Sparkles, Undo2, Redo2, ArrowRight, X } from 'lucide-react';

const EXAMPLE_PROMPTS = [
  'Cómoda Luis XV 6 patas en nogal con tallado floral',
  'Aparador 170 cm con 4 puertas y grabado geométrico Art Déco',
  'Petiribí, líneas rectas y patas cónicas inclinadas 12 grados',
  'Vitrina de estilo con puertas de vidrio y 3 estantes',
];

export default function PromptBar({
  onSubmitPrompt,
  lastFeedback,
  onClearFeedback,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  mobileOpen = false,
  onCloseMobile,
}) {
  const [text, setText] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSubmitPrompt(text.trim());
    setText('');
  };

  const handleChip = (sample) => {
    onSubmitPrompt(sample);
  };

  return (
    <div className={`prompt-bar-wrap ${mobileOpen ? 'mobile-open' : ''}`}>
      <form className="prompt-bar-inner" onSubmit={handleSubmit}>
        <Sparkles size={16} className="prompt-icon" aria-hidden="true" />
        <input
          id="prompt-design-input"
          type="text"
          className="prompt-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='Ej: "6 patas torneadas, petiribí, tallado floral, 150 cm"'
          aria-label="Instrucción por prompt para modificar el mueble"
        />
        <button
          id="btn-undo"
          type="button"
          className="btn btn-ghost btn-icon"
          title="Deshacer cambio"
          disabled={!canUndo}
          onClick={onUndo}
        >
          <Undo2 size={15} />
        </button>
        <button
          id="btn-redo"
          type="button"
          className="btn btn-ghost btn-icon"
          title="Rehacer cambio"
          disabled={!canRedo}
          onClick={onRedo}
        >
          <Redo2 size={15} />
        </button>
        <button id="btn-apply-prompt" type="submit" className="btn btn-primary btn-sm">
          <span>Aplicar</span>
          <ArrowRight size={14} />
        </button>
        {onCloseMobile && (
          <button
            type="button"
            className="btn btn-ghost btn-icon mobile-only-btn"
            onClick={onCloseMobile}
            aria-label="Cerrar barra de prompt"
          >
            <X size={15} />
          </button>
        )}
      </form>

      {lastFeedback ? (
        <div className="prompt-feedback" role="status">
          <span>{lastFeedback}</span>
          <button
            type="button"
            onClick={onClearFeedback}
            style={{ color: '#e7d6bc', fontWeight: 700, fontSize: 13 }}
          >
            ×
          </button>
        </div>
      ) : (
        <div className="prompt-chips" aria-label="Ejemplos rápidos de prompt">
          {EXAMPLE_PROMPTS.map((sample, i) => (
            <button
              key={i}
              type="button"
              className="prompt-chip"
              onClick={() => handleChip(sample)}
            >
              {sample}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
