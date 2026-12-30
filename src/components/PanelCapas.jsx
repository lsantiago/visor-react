export default function PanelCapas({
  basemap,
  isBusy,
  isConfigured,
  message,
  onBasemapChange,
  onClear,
  onFieldsChange,
  onLoad,
  onTableChange,
  selectedFields,
  tables,
  selectedTable,
  canClear,
}) {
  return (
    <>
      <div className="field">
        <label htmlFor="basemap-select">Mapa base</label>
        <select
          id="basemap-select"
          value={basemap}
          onChange={(event) => onBasemapChange(event.target.value)}
        >
          <option value="esri">ESRI · Satellite - Light veil</option>
          <option value="liberty">OpenFreeMap · Liberty</option>
        </select>
      </div>

      <section aria-labelledby="layer-heading">
        <h2 className="section-label" id="layer-heading">
          Capa geográfica <span className="count-badge">6</span>
        </h2>
        <div className="field">
          <label htmlFor="table-select">Tabla</label>
          <select
            id="table-select"
            value={selectedTable?.name ?? ''}
            onChange={(event) => onTableChange(event.target.value)}
            disabled={isBusy}
            aria-describedby="table-meta"
          >
            <option value="">Selecciona una tabla…</option>
            {tables.map((table) => (
              <option key={table.name} value={table.name}>
                {table.label}
              </option>
            ))}
          </select>
        </div>
        <div className="table-meta" id="table-meta" aria-live="polite">
          {selectedTable &&
            [
              `${selectedTable.rows.toLocaleString('es-EC')} filas`,
              `SRID ${selectedTable.srid === 0 ? 'sin definir' : selectedTable.srid}`,
              selectedTable.geometryType,
            ].map((text) => (
              <span className="meta-chip" key={text}>
                {text}
              </span>
            ))}
        </div>
      </section>

      <section className="field-section" aria-labelledby="fields-heading">
        <h2 className="section-label" id="fields-heading">
          Campos para el detalle
        </h2>
        <p className="field-hint">
          {selectedTable
            ? 'Marca los atributos que quieras ver al seleccionar una entidad. La geometría se incluye automáticamente.'
            : 'Primero selecciona una tabla. La geometría se usa para dibujar la capa.'}
        </p>
        {selectedTable && (
          <div className="field-list">
            {selectedTable.fields.map((field) => (
              <label className="field-option" key={field}>
                <input
                  type="checkbox"
                  name="display-fields"
                  value={field}
                  checked={selectedFields.includes(field)}
                  disabled={isBusy}
                  onChange={(event) => onFieldsChange(field, event.target.checked)}
                />
                <code>{field}</code>
              </label>
            ))}
          </div>
        )}
      </section>

      <div className="action-row">
        <button
          className="button button-primary"
          type="button"
          onClick={onLoad}
          disabled={!selectedTable || isBusy || !isConfigured}
        >
          <span aria-hidden="true">＋</span>
          {isBusy ? 'Cargando…' : 'Mostrar en el mapa'}
        </button>
        <button
          className="button button-secondary"
          type="button"
          onClick={onClear}
          disabled={!canClear || isBusy}
          aria-label="Quitar capa"
        >
          Quitar
        </button>
      </div>

      <div className="message" data-kind={message.kind} role="status" aria-live="polite">
        {message.text}
      </div>
    </>
  )
}
