export function getMapLayerIds(table) {
  const prefix = `data-${table.name}`
  if (table.cluster) {
    return [`${prefix}-clusters`, `${prefix}-cluster-count`, `${prefix}-points`]
  }
  if (table.geometryType === 'POINT') return [`${prefix}-points`]
  if (table.geometryType.includes('LINE')) return [`${prefix}-lines`]
  if (table.geometryType.includes('POLYGON')) {
    return [`${prefix}-fills`, `${prefix}-outlines`]
  }
  return [
    `${prefix}-points`,
    `${prefix}-lines`,
    `${prefix}-fills`,
    `${prefix}-outlines`,
  ]
}

function addLayerIfMissing(map, layer) {
  if (!map.getLayer(layer.id)) map.addLayer(layer)
}

function addMapLayers(map, entry) {
  const { table, collection } = entry
  const sourceId = `data-${table.name}`

  if (!map.getSource(sourceId)) {
    map.addSource(sourceId, {
      type: 'geojson',
      data: collection,
      ...(table.cluster ? { cluster: true, clusterRadius: 60, clusterMaxZoom: 13 } : {}),
    })
  } else {
    map.getSource(sourceId).setData(collection)
  }

  const prefix = sourceId
  const visibility = entry.visible ? 'visible' : 'none'
  const layout = { visibility }

  if (table.cluster) {
    addLayerIfMissing(map, {
      id: `${prefix}-clusters`,
      type: 'circle',
      source: sourceId,
      filter: ['has', 'point_count'],
      layout,
      paint: {
        'circle-color': [
          'step',
          ['get', 'point_count'],
          '#225b45',
          100,
          '#174633',
        ],
        'circle-radius': ['step', ['get', 'point_count'], 18, 10, 21, 100, 24],
        'circle-stroke-color': 'rgba(255, 255, 255, 0.92)',
        'circle-stroke-width': 2,
      },
    })
    addLayerIfMissing(map, {
      id: `${prefix}-cluster-count`,
      type: 'symbol',
      source: sourceId,
      filter: ['has', 'point_count'],
      layout: {
        ...layout,
        'text-field': ['get', 'point_count_abbreviated'],
        'text-font': ['Noto Sans Regular'],
        'text-size': 12,
      },
      paint: { 'text-color': '#fff' },
    })
    addLayerIfMissing(map, {
      id: `${prefix}-points`,
      type: 'circle',
      source: sourceId,
      filter: ['!', ['has', 'point_count']],
      layout,
      paint: {
        'circle-color': table.color,
        'circle-radius': 5,
        'circle-stroke-color': '#fff',
        'circle-stroke-width': 2,
        'circle-opacity': 0.92,
      },
    })
    return
  }

  if (table.geometryType === 'POINT' || table.geometryType === 'GEOMETRY') {
    addLayerIfMissing(map, {
      id: `${prefix}-points`,
      type: 'circle',
      source: sourceId,
      ...(table.geometryType === 'GEOMETRY'
        ? { filter: ['==', ['geometry-type'], 'Point'] }
        : {}),
      layout,
      paint: {
        'circle-color': table.color,
        'circle-radius': table.highlight ? 6 : 5,
        'circle-stroke-color': table.highlight ? '#172922' : '#fff',
        'circle-stroke-width': table.highlight ? 2 : 1.5,
        'circle-opacity': 0.92,
      },
    })
  }

  if (table.geometryType.includes('LINE') || table.geometryType === 'GEOMETRY') {
    addLayerIfMissing(map, {
      id: `${prefix}-lines`,
      type: 'line',
      source: sourceId,
      ...(table.geometryType === 'GEOMETRY'
        ? { filter: ['==', ['geometry-type'], 'LineString'] }
        : {}),
      layout,
      paint: {
        'line-color': table.color,
        'line-width': 3,
        'line-opacity': 0.88,
      },
    })
  }

  if (table.geometryType.includes('POLYGON') || table.geometryType === 'GEOMETRY') {
    const filter =
      table.geometryType === 'GEOMETRY'
        ? { filter: ['==', ['geometry-type'], 'Polygon'] }
        : {}
    addLayerIfMissing(map, {
      id: `${prefix}-fills`,
      type: 'fill',
      source: sourceId,
      ...filter,
      layout,
      paint: {
        'fill-color': table.color,
        'fill-opacity': table.fillOpacity ?? 0.28,
      },
    })
    addLayerIfMissing(map, {
      id: `${prefix}-outlines`,
      type: 'line',
      source: sourceId,
      ...filter,
      layout,
      paint: {
        'line-color': table.color,
        'line-width': table.highlight ? 2.5 : 1.5,
        'line-opacity': 0.88,
      },
    })
  }
}

export function syncMapLayers(map, entries, activeNames) {
  if (!map.isStyleLoaded()) return

  const currentNames = new Set(entries.map(({ table }) => table.name))
  for (const name of activeNames.current) {
    if (currentNames.has(name)) continue
    const sourceId = `data-${name}`
    const layerIds = [
      `${sourceId}-clusters`,
      `${sourceId}-cluster-count`,
      `${sourceId}-points`,
      `${sourceId}-lines`,
      `${sourceId}-fills`,
      `${sourceId}-outlines`,
    ]
    for (const id of layerIds) {
      if (map.getLayer(id)) map.removeLayer(id)
    }
    if (map.getSource(sourceId)) map.removeSource(sourceId)
  }

  for (const entry of entries) {
    addMapLayers(map, entry)
    for (const id of getMapLayerIds(entry.table)) {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, 'visibility', entry.visible ? 'visible' : 'none')
        // Los resultados de una consulta siempre quedan encima de las demás capas.
        if (entry.table.highlight) map.moveLayer(id)
      }
    }
  }

  activeNames.current = currentNames
}

export function buildPopupContent(properties, fields) {
  const content = document.createElement('div')
  content.className = 'map-popup'

  const heading = document.createElement('p')
  heading.className = 'popup-title'
  heading.textContent = 'Detalle de la entidad'
  content.append(heading)

  if (fields.length === 0) {
    const message = document.createElement('p')
    message.textContent = 'No se seleccionaron campos para esta capa.'
    content.append(message)
    return content
  }

  const list = document.createElement('dl')
  list.className = 'popup-list'
  for (const field of fields) {
    const term = document.createElement('dt')
    term.className = 'popup-key'
    term.textContent = field
    const value = document.createElement('dd')
    value.className = 'popup-value'
    value.textContent = properties[field] == null ? '—' : String(properties[field])
    list.append(term, value)
  }
  content.append(list)
  return content
}

export function getCollectionBounds(collection, bounds) {
  function includeGeometry(geometry) {
    if (geometry.type === 'GeometryCollection') {
      for (const child of geometry.geometries) includeGeometry(child)
      return
    }
    includeCoordinates(geometry.coordinates)
  }

  function includeCoordinates(value) {
    if (!Array.isArray(value)) return
    if (
      value.length >= 2 &&
      typeof value[0] === 'number' &&
      typeof value[1] === 'number'
    ) {
      bounds.extend(value)
      return
    }
    for (const child of value) includeCoordinates(child)
  }

  for (const feature of collection.features) {
    includeGeometry(feature.geometry)
  }
  return bounds
}
