export const MAP_LOCALE = {
  'AttributionControl.ToggleAttribution': 'Mostrar u ocultar créditos',
  'GeolocateControl.FindMyLocation': 'Mi ubicación',
  'GeolocateControl.LocationNotAvailable': 'Ubicación no disponible',
  'NavigationControl.ZoomIn': 'Acercar',
  'NavigationControl.ZoomOut': 'Alejar',
  'Popup.Close': 'Cerrar',
}

const HOME_ICON =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/></svg>'

export function createHomeControl(view) {
  let container

  return {
    onAdd(map) {
      container = document.createElement('div')
      container.className = 'maplibregl-ctrl maplibregl-ctrl-group'
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'home-control'
      button.title = 'Volver a la vista inicial'
      button.setAttribute('aria-label', button.title)
      button.innerHTML = HOME_ICON
      button.addEventListener('click', () => map.easeTo({ ...view, bearing: 0 }))
      container.append(button)
      return container
    },
    onRemove() {
      container.remove()
    },
  }
}

export function formatCoordinates({ lng, lat }) {
  return `Lat ${lat.toFixed(5)} · Lon ${lng.toFixed(5)}`
}
