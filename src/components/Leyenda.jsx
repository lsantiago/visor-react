function symbolShape(geometryType) {
  if (geometryType === 'POINT') return 'point'
  if (geometryType.includes('LINE')) return 'line'
  return 'area'
}

export default function Leyenda({ layers, onVisibilityChange }) {
  return (
    <section className="field-section" aria-labelledby="legend-heading">
      <h2 className="section-label" id="legend-heading">
        Capas y leyenda <span className="count-badge">{layers.length}</span>
      </h2>
      <p className="field-hint">
        Carga una capa arriba para activar o desactivar su visualización.
      </p>
      <div className="layer-list">
        {layers.map(({ table, loaded, visible, featureCount }) => (
          <label className="layer-row" key={table.name}>
            <input
              type="checkbox"
              checked={loaded && visible}
              disabled={!loaded}
              aria-label={`Mostrar ${table.label}`}
              onChange={(event) =>
                onVisibilityChange(table.name, event.target.checked)
              }
            />
            <span
              className={`legend-symbol legend-${symbolShape(table.geometryType)}`}
              style={{ '--symbol-color': table.color }}
              aria-hidden="true"
            />
            <span className="layer-name">{table.label}</span>
            <small>
              {loaded ? `${featureCount.toLocaleString('es-EC')} entidades` : 'Sin cargar'}
            </small>
          </label>
        ))}
      </div>
    </section>
  )
}
