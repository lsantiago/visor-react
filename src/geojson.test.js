import assert from 'node:assert/strict'
import test from 'node:test'
import { makeFeatureCollection, parseGeometry } from './geojson.js'

test('parseGeometry reads a little-endian WKB point', () => {
  assert.deepEqual(
    parseGeometry('0101000000000000000000F03F0000000000000040'),
    { type: 'Point', coordinates: [1, 2] },
  )
})

test('parseGeometry reads a bytea-prefixed big-endian WKB point', () => {
  assert.deepEqual(
    parseGeometry('\\x00000000013ff00000000000004000000000000000'),
    { type: 'Point', coordinates: [1, 2] },
  )
})

test('parseGeometry accepts GeoJSON values returned directly by the API', () => {
  assert.deepEqual(
    parseGeometry({ type: 'Point', coordinates: [-78.3, -1.65] }),
    { type: 'Point', coordinates: [-78.3, -1.65] },
  )
})

test('makeFeatureCollection skips malformed geometries without dropping valid rows', () => {
  const result = makeFeatureCollection(
    [
      { geom: 'not-wkb', nombre: 'Inválido' },
      {
        geom: '0101000000000000000000F03F0000000000000040',
        nombre: 'Válido',
      },
    ],
    ['nombre'],
  )

  assert.equal(result.skipped, 1)
  assert.deepEqual(result.collection.features, [
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [1, 2] },
      properties: { nombre: 'Válido' },
    },
  ])
})
