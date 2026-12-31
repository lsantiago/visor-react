import { useCallback, useEffect, useMemo, useState } from 'react'
import AcercaDe from './components/AcercaDe.jsx'
import Encabezado from './components/Encabezado.jsx'
import PanelLateral from './components/PanelLateral.jsx'
import Leyenda from './components/Leyenda.jsx'
import Mapa from './components/Mapa.jsx'
import PanelCapas from './components/PanelCapas.jsx'
import PanelConsultas from './components/PanelConsultas.jsx'
import {
  CENTER_LAYER,
  QUERY_LAYER,
  RADIUS_LAYER,
  TABLES,
  getTableByName,
} from './data/tables.js'
import { loadLayerData } from './lib/loadLayer.js'
import { isSupabaseConfigured } from './lib/supabase.js'
import 'maplibre-gl/dist/maplibre-gl.css'
import './App.css'

const initialMessage = isSupabaseConfigured
  ? { text: 'Selecciona una tabla para ver sus campos disponibles.', kind: 'info' }
  : {
      text: 'Configura VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY en .env.',
      kind: 'warning',
    }

function App() {
  const [basemap, setBasemap] = useState('esri')
  const [selectedTableName, setSelectedTableName] = useState('')
  const [selectedFieldsByTable, setSelectedFieldsByTable] = useState({})
  const [loadedLayers, setLoadedLayers] = useState({})
  const [loadingTable, setLoadingTable] = useState(null)
  const [message, setMessage] = useState(initialMessage)
  const [connectionState, setConnectionState] = useState(
    isSupabaseConfigured ? 'Esperando selección' : 'Falta configuración',
  )
  const [mapError, setMapError] = useState('')
  const [queryResult, setQueryResult] = useState(null)
  const [pickHandler, setPickHandler] = useState(null)
  const handlePickRequest = useCallback((handler) => {
    setPickHandler(() => handler)
  }, [])
  const [activeTab, setActiveTab] = useState('capas')
  const [isPanelOpen, setIsPanelOpen] = useState(false)

  useEffect(() => {
    if (!isPanelOpen) return undefined
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsPanelOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [isPanelOpen])

  const selectedTable = getTableByName(selectedTableName)
  const selectedFields = selectedTable
    ? (selectedFieldsByTable[selectedTable.name] ?? [])
    : []
  const layerEntries = useMemo(
    () =>
      TABLES.flatMap((table) =>
        loadedLayers[table.name] ? [loadedLayers[table.name]] : [],
      ),
    [loadedLayers],
  )
  const mapLayers = useMemo(() => {
    if (!queryResult) return layerEntries
    const isNearby = queryResult.kind === 'cercania'
    const layer = (table, collection, fields = []) => ({
      table,
      collection,
      fields,
      visible: true,
    })
    const pobladosFields = getTableByName('poblados').fields
    return [
      ...layerEntries.map((entry) =>
        entry.table.name === 'poblados' ? { ...entry, visible: false } : entry,
      ),
      ...(isNearby ? [layer(RADIUS_LAYER, queryResult.area)] : []),
      layer(
        // En cercanía se encuadra el círculo, no los puntos.
        isNearby ? { ...QUERY_LAYER, fit: false } : QUERY_LAYER,
        queryResult.collection,
        isNearby ? [...pobladosFields, 'distancia_m'] : pobladosFields,
      ),
      ...(isNearby ? [layer(CENTER_LAYER, queryResult.center)] : []),
    ]
  }, [layerEntries, queryResult])
  const queryLayers = mapLayers
    .filter(({ table }) => !TABLES.includes(table))
    .map(({ table }) => table)
  const legendLayers = TABLES.map((table) => {
    const entry = loadedLayers[table.name]
    return {
      table,
      loaded: Boolean(entry),
      visible: entry?.visible ?? false,
      featureCount: entry?.collection.features.length ?? 0,
    }
  })

  function handleTableChange(name) {
    setSelectedTableName(name)
    const table = getTableByName(name)
    if (!table) {
      setMessage({
        text: 'Selecciona una tabla para ver sus campos disponibles.',
        kind: 'info',
      })
      return
    }

    setMessage(
      table.srid === 0
        ? {
            text: 'Esta capa no tiene SRID definido. La ubicación puede no coincidir con el mapa base.',
            kind: 'warning',
          }
        : {
            text: 'Elige los campos del detalle o muestra solo la geometría.',
            kind: 'info',
          },
    )
  }

  function handleFieldsChange(field, checked) {
    setSelectedFieldsByTable((current) => {
      const fields = current[selectedTable.name] ?? []
      return {
        ...current,
        [selectedTable.name]: checked
          ? [...fields, field]
          : fields.filter((selectedField) => selectedField !== field),
      }
    })
  }

  async function handleLoadLayer() {
    if (!selectedTable || loadingTable) return

    setLoadingTable(selectedTable.name)
    setConnectionState('Consultando Supabase…')
    setMessage({
      text: `Consultando la geometría de «${selectedTable.label}» y los campos elegidos…`,
      kind: 'info',
    })

    try {
      const result = await loadLayerData(
        selectedTable,
        selectedFields,
        ({ loaded, total, table }) => {
          setMessage({
            text: `Cargando «${table.label}»: ${loaded.toLocaleString('es-EC')} de ${total.toLocaleString('es-EC')} registros…`,
            kind: 'info',
          })
        },
      )
      if (result.collection.features.length === 0) {
        throw new Error('La tabla no devolvió geometrías que el visor pueda dibujar.')
      }

      setLoadedLayers((current) => ({
        ...current,
        [selectedTable.name]: {
          table: selectedTable,
          fields: [...selectedFields],
          collection: result.collection,
          skipped: result.skipped,
          visible: true,
        },
      }))

      const skippedNote = result.skipped
        ? ` Se omitieron ${result.skipped} geometrías no válidas.`
        : ''
      const sridNote =
        selectedTable.srid === 0
          ? ' Revisa el sistema de coordenadas: el SRID está sin definir.'
          : ''
      const layerMessage = selectedTable.cluster
        ? `${result.collection.features.length.toLocaleString('es-EC')} poblados agrupados. Acerca el zoom o pulsa un grupo para ver puntos individuales.`
        : `${result.collection.features.length.toLocaleString('es-EC')} entidades de «${selectedTable.label}» en el mapa.`

      setMessage({
        text: `${layerMessage}${skippedNote}${sridNote}`,
        kind: selectedTable.srid === 0 ? 'warning' : 'info',
      })
      setConnectionState('Conectado a Supabase')
    } catch (error) {
      setMessage({
        text: `No se pudo cargar la capa. ${error.message}`,
        kind: 'error',
      })
      setConnectionState('No se pudo cargar')
    } finally {
      setLoadingTable(null)
    }
  }

  function handleClearLayer() {
    if (!selectedTable) return
    setLoadedLayers((current) => {
      const next = { ...current }
      delete next[selectedTable.name]
      return next
    })
    setMessage({
      text: 'Capa seleccionada quitada. No se ha eliminado ningún dato de Supabase.',
      kind: 'info',
    })
  }

  function handleVisibilityChange(name, visible) {
    setLoadedLayers((current) => ({
      ...current,
      [name]: { ...current[name], visible },
    }))
  }

  return (
    <>
      <Encabezado
        connectionState={connectionState}
        isPanelOpen={isPanelOpen}
        onTogglePanel={() => setIsPanelOpen((open) => !open)}
      />

      <main className="workspace">
        <PanelLateral
          activeTab={activeTab}
          isOpen={isPanelOpen}
          onTabChange={setActiveTab}
          tabs={[
            {
              id: 'capas',
              label: 'Capas',
              content: (
                <>
          <PanelCapas
            basemap={basemap}
            isBusy={Boolean(loadingTable)}
            isConfigured={isSupabaseConfigured}
            message={message}
            onBasemapChange={setBasemap}
            onClear={handleClearLayer}
            onFieldsChange={handleFieldsChange}
            onLoad={handleLoadLayer}
            onTableChange={handleTableChange}
            selectedFields={selectedFields}
            tables={TABLES}
            selectedTable={selectedTable}
            canClear={Boolean(selectedTable && loadedLayers[selectedTable.name])}
          />
          <Leyenda
            layers={legendLayers}
            queryLayers={queryLayers}
            onVisibilityChange={handleVisibilityChange}
          />
                </>
              ),
            },
            {
              id: 'consultas',
              label: 'Consultas',
              content: (
                <PanelConsultas
                  highlightColor={QUERY_LAYER.color}
                  result={queryResult}
                  onResult={setQueryResult}
                  onPickRequest={handlePickRequest}
                  // En el celular el panel tapa el mapa: se cierra para elegir.
                  onPickStart={() => setIsPanelOpen(false)}
                  isActive={activeTab === 'consultas'}
                />
              ),
            },
            { id: 'acerca', label: 'Acerca de', content: <AcercaDe /> },
          ]}
        />

        <Mapa
          basemap={basemap}
          layers={mapLayers}
          onPick={
            pickHandler &&
            ((lngLat) => {
              pickHandler(lngLat)
              setIsPanelOpen(true)
            })
          }
          onLocationError={() =>
            setMapError(
              'No se pudo obtener tu ubicación. Revisa el permiso de ubicación del navegador.',
            )
          }
          onMapError={(error) =>
            setMapError(`No se pudo cargar un recurso del mapa. ${error.message}`)
          }
        />
      </main>
      {mapError && (
        <div className="map-alert" role="status">
          {mapError}
          <button
            type="button"
            aria-label="Cerrar aviso del mapa"
            onClick={() => setMapError('')}
          >
            ×
          </button>
        </div>
      )}
    </>
  )
}

export default App
