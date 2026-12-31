import { useEffect, useRef } from 'react'
import * as maplibregl from 'maplibre-gl'
import mapWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import SelectorMapaBase from './SelectorMapaBase.jsx'
import { BASEMAPS } from '../data/tables.js'
import { MAP_LOCALE, createHomeControl, formatCoordinates } from '../map/controls.js'
import {
  buildPopupContent,
  getCollectionBounds,
  getMapLayerIds,
  syncMapLayers,
} from '../map/mapLayers.js'

maplibregl.setWorkerUrl(mapWorkerUrl)

const INITIAL_VIEW = { center: [-78.3, -1.65], zoom: 6 }

function makeMapEntryLayerLookup(entries) {
  return new Map(
    entries.flatMap((entry) =>
      getMapLayerIds(entry.table).map((layerId) => [layerId, entry]),
    ),
  )
}

const isInteractive = ({ table, visible }) =>
  visible && table.interactive !== false

export default function Mapa({
  basemap,
  layers,
  onBasemapChange,
  onLocationError,
  onMapError,
  onPick,
}) {
  const pickRef = useRef(onPick)
  const coordinatesRef = useRef(null)
  const locationErrorRef = useRef(onLocationError)
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const popupRef = useRef(null)
  const activeNamesRef = useRef(new Set())
  const previousCollectionsRef = useRef(new Map())
  const latestLayersRef = useRef(layers)
  const latestErrorHandlerRef = useRef(onMapError)
  const initialBasemapRef = useRef(basemap)
  const appliedBasemapRef = useRef(basemap)

  useEffect(() => {
    latestLayersRef.current = layers
    const open = popupRef.current
    if (open && !layers.some((e) => e.visible && e.collection === open.collection)) {
      open.popup.remove()
      popupRef.current = null
    }
    const map = mapRef.current
    if (!map) return undefined
    const sync = () =>
      syncMapLayers(map, latestLayersRef.current, activeNamesRef)
    if (map.isStyleLoaded()) {
      sync()
      return undefined
    }
    // Mientras cargan teselas o datos, aplica el cambio al quedar libre.
    map.once('idle', sync)
    return () => map.off('idle', sync)
  }, [layers])

  useEffect(() => {
    latestErrorHandlerRef.current = onMapError
    locationErrorRef.current = onLocationError
  }, [onMapError, onLocationError])

  useEffect(() => {
    pickRef.current = onPick
    const map = mapRef.current
    if (map) map.getCanvas().style.cursor = onPick ? 'crosshair' : ''
  }, [onPick])

  useEffect(() => {
    if (!containerRef.current) return undefined

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: BASEMAPS[initialBasemapRef.current],
      ...INITIAL_VIEW,
      minZoom: 4,
      maxZoom: 18,
      maxPitch: 0,
      locale: MAP_LOCALE,
      attributionControl: { compact: true },
    })
    mapRef.current = map
    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      'top-right',
    )
    const geolocate = new maplibregl.GeolocateControl({
      positionOptions: { enableHighAccuracy: true, timeout: 10000 },
      fitBoundsOptions: { maxZoom: 14 },
    })
    geolocate.on('error', () => locationErrorRef.current?.())
    map.addControl(geolocate, 'top-right')
    map.addControl(createHomeControl(INITIAL_VIEW), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')

    const showCoordinates = ({ lngLat }) => {
      coordinatesRef.current.textContent = formatCoordinates(lngLat.wrap())
    }
    map.on('mousemove', showCoordinates)
    // En pantallas táctiles no hay cursor: se muestra el punto tocado.
    map.on('click', showCoordinates)

    const syncLayers = () =>
      syncMapLayers(map, latestLayersRef.current, activeNamesRef)
    map.on('style.load', syncLayers)
    map.on('error', (event) => {
      if (event.error) latestErrorHandlerRef.current?.(event.error)
    })

    map.on('click', (event) => {
      if (pickRef.current) {
        pickRef.current(event.lngLat.wrap())
        return
      }

      const visibleEntries = latestLayersRef.current.filter(isInteractive)
      const layerIds = visibleEntries
        .flatMap(({ table }) => getMapLayerIds(table))
        .filter((layerId) => map.getLayer(layerId))
      if (layerIds.length === 0) return

      const [feature] = map.queryRenderedFeatures(event.point, { layers: layerIds })
      if (!feature) return

      if (feature.properties?.cluster_id != null) {
        const source = map.getSource(feature.layer.source)
        if (!source || typeof source.getClusterExpansionZoom !== 'function') {
          latestErrorHandlerRef.current?.(
            new Error('No se pudo determinar el zoom del grupo seleccionado.'),
          )
          return
        }

        source
          .getClusterExpansionZoom(Number(feature.properties.cluster_id))
          .then((zoom) => {
            map.easeTo({ center: feature.geometry.coordinates, zoom })
          })
          .catch((error) => latestErrorHandlerRef.current?.(error))
        return
      }

      const entry = makeMapEntryLayerLookup(visibleEntries).get(feature.layer.id)
      if (!entry) return

      const popup = new maplibregl.Popup({ maxWidth: '320px' })
        .setLngLat(event.lngLat)
        .setDOMContent(buildPopupContent(feature.properties ?? {}, entry.fields))
        .addTo(map)
      popupRef.current = { popup, collection: entry.collection }
    })

    map.on('mousemove', (event) => {
      if (pickRef.current) {
        map.getCanvas().style.cursor = 'crosshair'
        return
      }
      const layerIds = latestLayersRef.current
        .filter(isInteractive)
        .flatMap(({ table }) => getMapLayerIds(table))
        .filter((layerId) => map.getLayer(layerId))
      const hasFeature =
        layerIds.length > 0 &&
        map.queryRenderedFeatures(event.point, { layers: layerIds }).length > 0
      map.getCanvas().style.cursor = hasFeature ? 'pointer' : ''
    })

    const observer = new ResizeObserver(() => map.resize())
    observer.observe(containerRef.current)

    return () => {
      observer.disconnect()
      map.remove()
      mapRef.current = null
      activeNamesRef.current = new Set()
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || appliedBasemapRef.current === basemap) return
    appliedBasemapRef.current = basemap
    map.setStyle(BASEMAPS[basemap])
  }, [basemap])

  useEffect(() => {
    const map = mapRef.current
    let changedEntry = null
    const currentNames = new Set()
    for (const entry of layers) {
      currentNames.add(entry.table.name)
      if (
        entry.table.fit !== false &&
        previousCollectionsRef.current.get(entry.table.name) !== entry.collection
      ) {
        changedEntry = entry
      }
      previousCollectionsRef.current.set(entry.table.name, entry.collection)
    }
    for (const name of previousCollectionsRef.current.keys()) {
      if (!currentNames.has(name)) previousCollectionsRef.current.delete(name)
    }

    if (map && changedEntry) {
      const bounds = getCollectionBounds(
        changedEntry.collection,
        new maplibregl.LngLatBounds(),
      )
      if (!bounds.isEmpty()) {
        map.fitBounds(bounds, {
          padding: 56,
          maxZoom: changedEntry.table.maxZoom ?? 13,
          duration: 500,
        })
      }
    }
  }, [layers])

  return (
    <section className="map-shell" aria-label="Mapa interactivo de Ecuador">
      <div
        ref={containerRef}
        className="map"
        role="application"
        aria-label="Mapa, usa los controles de zoom o el teclado para explorar"
      />
      <SelectorMapaBase value={basemap} onChange={onBasemapChange} />
      <div ref={coordinatesRef} className="map-coordinates">
        Lat — · Lon —
      </div>
      {onPick && <div className="map-hint">Toca el mapa para elegir el punto</div>}
    </section>
  )
}
