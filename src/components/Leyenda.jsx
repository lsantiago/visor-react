function symbolShape(geometryType) {
  if (geometryType === 'POINT') return 'point'
  if (geometryType.includes('LINE')) return 'line'
  return 'area'
}

const GROUPS = [
  { shape: 'point', label: 'Puntos' },
  { shape: 'line', label: 'Líneas' },
  { shape: 'area', label: 'Polígonos' },
]

function Symbol({ table }) {
  return (
    <span
      className={`legend-symbol legend-${symbolShape(table.geometryType)}`}
      style={{ '--symbol-color': table.color }}
      aria-hidden="true"
    />
  )
}

export default function Leyenda({ layers, queryLayers, onVisibilityChange }) {
  return (
    <section className="field-section" aria-labelledby="legend-heading">
      <h2 className="section-label" id="legend-heading">
        Capas y leyenda <span className="count-badge">{layers.length}</span>
      </h2>
      <p className="field-hint">
        Carga una capa arriba para activar o desactivar su visualización.
      </p>
      {queryLayers.length > 0 && (
        <div className="layer-list">
          <h3 className="legend-group">Consulta activa</h3>
          {queryLayers.map((table) => (
            <div className="layer-row" key={table.name}>
              <Symbol table={table} />
              <span className="layer-name">{table.label}</span>
            </div>
          ))}
        </div>
      )}
      {GROUPS.map(({ shape, label }) => (
        <div className="layer-list" key={shape}>
          <h3 className="legend-group">{label}</h3>
          {layers
            .filter(({ table }) => symbolShape(table.geometryType) === shape)
            .map(({ table, loaded, visible, featureCount }) => (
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
                <Symbol table={table} />
                <span className="layer-name">{table.label}</span>
                <small>
                  {loaded
                    ? `${featureCount.toLocaleString('es-EC')} entidades`
                    : 'Sin cargar'}
                </small>
              </label>
            ))}
        </div>
      ))}
      <p className="field-hint legend-note">
        Los círculos con número agrupan poblados cercanos.
      </p>
    </section>
  )
}
