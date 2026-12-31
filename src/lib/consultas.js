import { supabase } from './supabase.js'

export async function fetchProvincias() {
  const { data, error } = await supabase
    .from('limite_provincial_conali_cne_2022_4326')
    .select('gid,provincia')
    .order('provincia')
  if (error) throw error
  return data
}

export async function fetchPobladosEnProvincia(gid) {
  const { data, error } = await supabase.rpc('poblados_en_provincia', {
    p_gid: gid,
  })
  if (error) {
    if (error.code === 'PGRST202') {
      throw new Error(
        'Falta crear la función poblados_en_provincia en Supabase.',
      )
    }
    throw error
  }
  return {
    total: data.total,
    collection: { type: 'FeatureCollection', features: data.features },
  }
}
