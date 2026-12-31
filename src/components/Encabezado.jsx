export default function Encabezado({ connectionState, isPanelOpen, onTogglePanel }) {
  return (
    <header className="app-header">
      <button
        type="button"
        className="panel-toggle"
        aria-controls="panel-visor"
        aria-expanded={isPanelOpen}
        onClick={onTogglePanel}
      >
        <span aria-hidden="true">{isPanelOpen ? '✕' : '☰'}</span>
        <span className="visually-hidden">
          {isPanelOpen ? 'Ocultar panel' : 'Abrir panel'}
        </span>
      </button>
      <div className="brand">
        <h1>Atlas · Ecuador</h1>
        <p>Poblados, vías y límites del Ecuador</p>
      </div>
      <div className="connection-state" role="status" aria-live="polite">
        <span className="state-dot" aria-hidden="true" />
        <span className="connection-text">{connectionState}</span>
      </div>
    </header>
  )
}
