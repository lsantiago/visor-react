export function readWkbGeometry(hex) {
  const cleanHex = hex.replace(/^\\+x/i, '').replace(/\s/g, '')
  if (!/^(?:[0-9a-f]{2})+$/i.test(cleanHex)) {
    throw new Error('La geometría no está en un formato WKB reconocido.')
  }

  const bytes = new Uint8Array(cleanHex.length / 2)
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(cleanHex.slice(index * 2, index * 2 + 2), 16)
  }

  const view = new DataView(bytes.buffer)
  let offset = 0

  function ensureAvailable(length) {
    if (offset + length > view.byteLength) {
      throw new Error('La geometría WKB está truncada.')
    }
  }

  function readGeometry(depth = 0) {
    if (depth > 32) throw new Error('La geometría WKB está anidada en exceso.')
    ensureAvailable(5)

    const byteOrder = view.getUint8(offset)
    offset += 1
    const littleEndian = byteOrder === 1
    if (byteOrder !== 0 && byteOrder !== 1) {
      throw new Error('Orden de bytes WKB no válido.')
    }

    let rawType = view.getUint32(offset, littleEndian)
    offset += 4
    const hasZ = (rawType & 0x80000000) !== 0
    const hasM = (rawType & 0x40000000) !== 0
    const hasSrid = (rawType & 0x20000000) !== 0
    rawType &= 0x1fffffff
    if (hasSrid) {
      ensureAvailable(4)
      offset += 4
    }

    let type = rawType
    let isoZ = false
    let isoM = false
    if (type >= 3000) {
      type -= 3000
      isoZ = true
      isoM = true
    } else if (type >= 2000) {
      type -= 2000
      isoM = true
    } else if (type >= 1000) {
      type -= 1000
      isoZ = true
    }
    const dimensions = 2 + Number(hasZ || isoZ) + Number(hasM || isoM)

    function readCount() {
      ensureAvailable(4)
      const count = view.getUint32(offset, littleEndian)
      offset += 4
      return count
    }

    function readPositions() {
      const count = readCount()
      const positions = []
      for (let index = 0; index < count; index += 1) {
        ensureAvailable(dimensions * 8)
        const x = view.getFloat64(offset, littleEndian)
        const y = view.getFloat64(offset + 8, littleEndian)
        offset += dimensions * 8
        positions.push([x, y])
      }
      return positions
    }

    if (type === 1) {
      ensureAvailable(dimensions * 8)
      const x = view.getFloat64(offset, littleEndian)
      const y = view.getFloat64(offset + 8, littleEndian)
      offset += dimensions * 8
      return { type: 'Point', coordinates: [x, y] }
    }
    if (type === 2) return { type: 'LineString', coordinates: readPositions() }
    if (type === 3) {
      const ringCount = readCount()
      const coordinates = []
      for (let index = 0; index < ringCount; index += 1) {
        coordinates.push(readPositions())
      }
      return { type: 'Polygon', coordinates }
    }
    if (type >= 4 && type <= 7) {
      const count = readCount()
      const children = []
      for (let index = 0; index < count; index += 1) {
        children.push(readGeometry(depth + 1))
      }
      if (type === 7) return { type: 'GeometryCollection', geometries: children }
      const outputType = {
        4: 'MultiPoint',
        5: 'MultiLineString',
        6: 'MultiPolygon',
      }[type]
      return { type: outputType, coordinates: children.map((child) => child.coordinates) }
    }

    throw new Error(`Tipo geométrico WKB no compatible: ${type}.`)
  }

  const geometry = readGeometry()
  if (offset !== bytes.length) {
    throw new Error('La geometría WKB contiene datos sobrantes.')
  }
  return geometry
}

export function parseGeometry(value) {
  if (value && typeof value === 'object' && typeof value.type === 'string') {
    return value
  }
  if (typeof value !== 'string') {
    throw new Error('No se recibió una geometría válida.')
  }

  const trimmed = value.trim()
  if (trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed)
    if (parsed && typeof parsed.type === 'string') return parsed
  }
  return readWkbGeometry(trimmed)
}

export function makeFeatureCollection(rows, fields) {
  const features = []
  let skipped = 0

  for (const row of rows) {
    try {
      const geometry = parseGeometry(row.geom)
      if (!geometry || !geometry.type) {
        skipped += 1
        continue
      }
      const properties = Object.fromEntries(
        fields.map((field) => [field, row[field]]),
      )
      features.push({ type: 'Feature', geometry, properties })
    } catch {
      skipped += 1
    }
  }

  return {
    collection: { type: 'FeatureCollection', features },
    skipped,
  }
}
