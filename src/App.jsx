import { useCallback, useEffect, useMemo, useState } from 'react'
import AcercaDe from './components/AcercaDe.jsx'
import Encabezado from './components/Encabezado.jsx'
import PanelLateral from './components/PanelLateral.jsx'
import ListaCapas from './components/ListaCapas.jsx'
import Mapa from './components/Mapa.jsx'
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

function without(object, key) {
  const next = { ...object }
  delete next[key]
  return next
}

function App() {
  const [basemap, setBasemap] = useState('esri')
  const [loadedLayers, setLoadedLayers] = useState({})
  const [progressByTable, setProgressByTable] = useState({})
  const [errorByTable, setErrorByTable] = useState({})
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
  const listedLayers = TABLES.map((table) => {
    const entry = loadedLayers[table.name]
    return {
      table,
      loaded: Boolean(entry),
      visible: entry?.visible ?? false,
      featureCount: entry?.collection.features.length ?? 0,
      skipped: entry?.skipped ?? 0,
      progress: progressByTable[table.name],
      error: errorByTable[table.name],
    }
  })
  let connectionState = 'Esperando selección'
  if (!isSupabaseConfigured) connectionState = 'Falta configuración'
  else if (Object.keys(progressByTable).length > 0) {
    connectionState = 'Consultando Supabase…'
  } else if (Object.keys(errorByTable).length > 0) {
    connectionState = 'No se pudo cargar'
  } else if (layerEntries.length > 0) connectionState = 'Conectado a Supabase'

  async function loadLayer(table) {
    const { name, fields } = table
    setProgressByTable((current) => ({ ...current, [name]: '' }))
    setErrorByTable((current) => without(current, name))

    try {
      const result = await loadLayerData(table, fields, ({ loaded, total }) => {
        setProgressByTable((current) => ({
          ...current,
          [name]: `${loaded.toLocaleString('es-EC')} de ${total.toLocaleString('es-EC')}`,
        }))
      })
      if (result.collection.features.length === 0) {
        throw new Error('La tabla no devolvió geometrías que el visor pueda dibujar.')
      }
      setLoadedLayers((current) => ({
        ...current,
        [name]: {
          table,
          fields,
          collection: result.collection,
          skipped: result.skipped,
          visible: true,
        },
      }))
    } catch (error) {
      setErrorByTable((current) => ({
        ...current,
        [name]: `No se pudo cargar la capa. ${error.message}`,
      }))
    } finally {
      setProgressByTable((current) => without(current, name))
    }
  }

  // La primera vez que se activa una capa se consulta; después solo se muestra u oculta.
  function handleToggleLayer(table, visible) {
    if (!loadedLayers[table.name]) {
      if (visible) loadLayer(table)
      return
    }
    setLoadedLayers((current) => ({
      ...current,
      [table.name]: { ...current[table.name], visible },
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
                <ListaCapas
                  isConfigured={isSupabaseConfigured}
                  layers={listedLayers}
                  queryLayers={queryLayers}
                  onToggle={handleToggleLayer}
                />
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
          onBasemapChange={setBasemap}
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
