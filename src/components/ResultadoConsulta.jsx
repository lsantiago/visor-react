export default function ResultadoConsulta({ highlightColor, total, children }) {
  return (
    <>
      <p className="query-total">
        <span
          className="legend-symbol legend-point"
          style={{ '--symbol-color': highlightColor }}
          aria-hidden="true"
        />
        <span>
          <strong>{total.toLocaleString('es-EC')}</strong> {children}
        </span>
      </p>
      <p className="field-hint">
        La capa completa de Poblados se oculta mientras la consulta está activa.
      </p>
    </>
  )
}
