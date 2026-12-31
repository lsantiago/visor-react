import { supabase } from './supabase.js'
import { makeFeatureCollection } from '../geojson.js'

const DEFAULT_PAGE_SIZE = 1000

export async function loadLayerData(table, fields, onProgress) {
  if (!supabase) {
    throw new Error(
      'Configura VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY en .env.',
    )
  }

  const columns = ['geom', ...fields].join(',')
  const orderField =
    table.name === 'provincias' || table.name === 'hospitales_cuenca'
      ? 'id'
      : 'gid'
  const pageSize = table.pageSize ?? DEFAULT_PAGE_SIZE
  const rows = []
  let offset = 0
  let total = null

  while (total === null || offset < total) {
    const { data, error, count } = await supabase
      .from(table.source ?? table.name)
      .select(columns, { count: 'exact' })
      .order(orderField, { ascending: true })
      .range(offset, offset + pageSize - 1)

    if (error) {
      throw new Error(
        `Supabase respondió ${error.code ?? ''} ${error.message}`.trim(),
      )
    }

    if (!Array.isArray(data)) {
      throw new Error('La respuesta de Supabase no tiene el formato esperado.')
    }
    if (data.length === 0 && count !== null && offset < count) {
      throw new Error('La consulta terminó antes de recibir todos los registros.')
    }

    rows.push(...data)
    offset += data.length
    total = count ?? (data.length < pageSize ? offset : null)

    if (data.length === 0) break
    if (total !== null && offset < total) {
      onProgress?.({ loaded: offset, total, table })
    }
  }

  return makeFeatureCollection(rows, fields)
}
