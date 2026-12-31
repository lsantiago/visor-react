export const TABLES = [
  {
    name: 'provincias',
    label: 'Provincias',
    rows: 11,
    srid: 4326,
    geometryType: 'POINT',
    color: '#b45309',
    fields: ['id', 'nombre', 'latitud', 'longitud'],
  },
  {
    name: 'poblados',
    label: 'Poblados',
    rows: 2675,
    srid: 4326,
    geometryType: 'POINT',
    color: '#28734e',
    cluster: true,
    fields: ['gid', 'f_code', 'nombre', 'provincia', 'tipo', 'soc'],
  },
  {
    name: 'vias',
    label: 'Vías',
    rows: 2377,
    srid: 4326,
    geometryType: 'MULTILINESTRING',
    color: '#a1262e',
    fields: ['gid', 'f_code', 'tipo', 'transitabl'],
  },
  {
    name: 'hospitales_cuenca',
    label: 'Hospitales de Cuenca',
    rows: 20,
    srid: 4326,
    geometryType: 'POINT',
    color: '#a21caf',
    fields: ['id', 'nombre', 'tipo', 'ciudad', 'servicios', 'nivel'],
  },
  {
    name: 'limite_provincial_conali_cne_2022_4326',
    label: 'Límites provinciales',
    rows: 25,
    srid: 4326,
    geometryType: 'MULTIPOLYGON',
    color: '#285ca6',
    // Copia simplificada para dibujar; las consultas usan la tabla original.
    source: 'limite_provincial_simplificado',
    fields: ['gid', 'codpro', 'provincia'],
  },
  {
    name: 'buffer_poblados_azuay',
    label: 'Buffers de poblados · Azuay',
    rows: 149,
    srid: 0,
    geometryType: 'GEOMETRY',
    color: '#a76409',
    fields: ['gid', 'nombre'],
  },
]

export const QUERY_LAYER = {
  name: 'consulta_poblados',
  label: 'Poblados de la consulta',
  geometryType: 'POINT',
  color: '#facc15',
  highlight: true,
}

export const RADIUS_LAYER = {
  name: 'consulta_radio',
  label: 'Radio de búsqueda',
  geometryType: 'POLYGON',
  color: '#facc15',
  highlight: true,
  interactive: false,
  fillOpacity: 0.16,
  maxZoom: 15,
}

export const CENTER_LAYER = {
  name: 'consulta_centro',
  label: 'Punto elegido',
  geometryType: 'POINT',
  color: '#dc2626',
  highlight: true,
  interactive: false,
  fit: false,
}

export const BASEMAPS = {
  esri: {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      'esri-satellite': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution:
          'Tiles &copy; Esri, Vantor, Earthstar Geographics, and the GIS User Community',
      },
    },
    layers: [
      {
        id: 'esri-satellite-light-veil',
        type: 'raster',
        source: 'esri-satellite',
        paint: {
          'raster-saturation': -0.2,
          'raster-contrast': -0.12,
          'raster-brightness-min': 0.12,
        },
      },
    ],
  },
  liberty: 'https://tiles.openfreemap.org/styles/liberty',
}

export function getTableByName(name) {
  return TABLES.find((table) => table.name === name) ?? null
}
