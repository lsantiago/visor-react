const GROUPS = [
  { shape: 'point', label: 'Puntos' },
  { shape: 'line', label: 'Líneas' },
  { shape: 'area', label: 'Polígonos' },
]

function symbolShape(geometryType) {
  if (geometryType === 'POINT') return 'point'
  if (geometryType.includes('LINE')) return 'line'
  return 'area'
}

function Symbol({ table }) {
  return (
    <span
      className={`legend-symbol legend-${symbolShape(table.geometryType)}`}
      style={{ '--symbol-color': table.color }}
      aria-hidden="true"
    />
  )
}

function LayerRow({ layer, onToggle }) {
  const { table, loaded, visible, featureCount, skipped, progress, error } = layer
  const isLoading = progress !== undefined
  const notes = []
  if (loaded && visible) {
    if (table.cluster) notes.push('Los círculos con número agrupan puntos cercanos.')
    if (table.srid === 0) {
      notes.push('Sin SRID definido: la ubicación puede no coincidir con el mapa.')
    }
    if (skipped) notes.push(`Se omitieron ${skipped} geometrías no válidas.`)
  }

  return (
    <li>
      <label className="layer-row">
        <input
          type="checkbox"
          checked={isLoading || (loaded && visible)}
          disabled={isLoading}
          onChange={(event) => onToggle(table, event.target.checked)}
        />
        <Symbol table={table} />
        <span className="layer-name">{table.label}</span>
        <small>
          {isLoading && (progress || 'Cargando…')}
          {loaded && featureCount.toLocaleString('es-EC')}
        </small>
      </label>
      {notes.map((note) => (
        <p className="layer-note" key={note}>
          {note}
        </p>
      ))}
      {error && (
        <p className="layer-note" data-kind="error" role="alert">
          {error}
        </p>
      )}
    </li>
  )
}

export default function ListaCapas({ isConfigured, layers, queryLayers, onToggle }) {
  return (
    <>
      {!isConfigured && (
        <p className="message" data-kind="warning">
          Configura VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY en .env.
        </p>
      )}
      {queryLayers.length > 0 && (
        <section>
          <h2 className="legend-group">Consulta activa</h2>
          <ul className="layer-list">
            {queryLayers.map((table) => (
              <li className="layer-row" key={table.name}>
                <Symbol table={table} />
                <span className="layer-name">{table.label}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {GROUPS.map(({ shape, label }) => (
        <section key={shape}>
          <h2 className="legend-group">{label}</h2>
          <ul className="layer-list">
            {layers
              .filter(({ table }) => symbolShape(table.geometryType) === shape)
              .map((layer) => (
                <LayerRow key={layer.table.name} layer={layer} onToggle={onToggle} />
              ))}
          </ul>
        </section>
      ))}
    </>
  )
}
