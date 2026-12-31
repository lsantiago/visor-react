import { supabase } from './supabase.js'

export async function fetchProvincias() {
  const { data, error } = await supabase
    .from('limite_provincial_conali_cne_2022_4326')
    .select('gid,provincia')
    .order('provincia')
  if (error) throw error
  return data
}

async function callRpc(name, params) {
  const { data, error } = await supabase.rpc(name, params)
  if (error) {
    if (error.code === 'PGRST202') {
      throw new Error(`Falta crear la función ${name} en Supabase.`)
    }
    throw error
  }
  return data
}

function toCollection(features) {
  return { type: 'FeatureCollection', features }
}

function toFeature(geometry) {
  return { type: 'Feature', geometry, properties: {} }
}

export async function fetchPobladosEnProvincia(gid) {
  const data = await callRpc('poblados_en_provincia', { p_gid: gid })
  return { total: data.total, collection: toCollection(data.features) }
}

export async function fetchPobladosCercanos({ lng, lat }, radius) {
  const data = await callRpc('poblados_cercanos', {
    p_lon: lng,
    p_lat: lat,
    p_radio_m: radius,
  })
  return {
    total: data.features.length,
    collection: toCollection(data.features),
    area: toCollection([toFeature(data.circle)]),
    center: toCollection([
      toFeature({ type: 'Point', coordinates: [lng, lat] }),
    ]),
  }
}
