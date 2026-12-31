import { useEffect, useState } from 'react'
import { fetchPobladosCercanos } from '../lib/consultas.js'
import { isSupabaseConfigured } from '../lib/supabase.js'
import ResultadoConsulta from './ResultadoConsulta.jsx'

const RADII = [1000, 3000, 5000]

export default function ConsultaCercania({
  highlightColor,
  result,
  onResult,
  onPickRequest,
  onPickStart,
  isActive,
}) {
  const [point, setPoint] = useState(null)
  const [radius, setRadius] = useState(RADII[0])
  // En el celular se activa solo con el botón, que además cierra el panel.
  const [isPicking, setIsPicking] = useState(
    () => isSupabaseConfigured && !window.matchMedia('(max-width: 760px)').matches,
  )
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    // Fuera de la pestaña Consultas, el clic vuelve a mostrar el detalle.
    if (!isPicking || !isActive) return undefined
    onPickRequest((lngLat) => {
      onResult(null)
      setError('')
      setIsLoading(true)
      setPoint({ lng: lngLat.lng, lat: lngLat.lat })
      setIsPicking(false)
    })
    return () => onPickRequest(null)
  }, [isPicking, isActive, onPickRequest, onResult])

  useEffect(() => {
    if (!point) return undefined
    let cancelled = false
    fetchPobladosCercanos(point, radius)
      .then((data) => {
        if (!cancelled) onResult({ kind: 'cercania', radius, ...data })
      })
      .catch((reason) => {
        if (!cancelled) setError(`No se pudo consultar. ${reason.message}`)
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [point, radius, onResult])

  function handleRadiusChange(value) {
    if (point) {
      onResult(null)
      setError('')
      setIsLoading(true)
    }
    setRadius(value)
  }

  function handleClear() {
    setPoint(null)
    setError('')
    setIsLoading(false)
    onResult(null)
  }

  return (
    <>
      <fieldset className="query-options">
        <legend>Distancia</legend>
        {RADII.map((value) => (
          <label key={value}>
            <input
              type="radio"
              name="query-radius"
              checked={radius === value}
              onChange={() => handleRadiusChange(value)}
            />
            {value / 1000} km
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        className="button button-primary query-pick"
        aria-pressed={isPicking}
        disabled={!isSupabaseConfigured}
        onClick={() => {
          if (!isPicking) onPickStart()
          setIsPicking(!isPicking)
        }}
      >
        {isPicking ? 'Cancelar selección' : 'Elegir punto en el mapa'}
      </button>
      <div className="query-status" role="status">
        {isPicking && <p className="message">Haz clic en el mapa.</p>}
        {isLoading && <p className="message">Consultando en PostGIS…</p>}
        {error && (
          <p className="message" data-kind="error">
            {error}
          </p>
        )}
        {result && (
          <>
            <ResultadoConsulta
              highlightColor={highlightColor}
              total={result.total}
            >
              poblados a {result.radius / 1000} km o menos
            </ResultadoConsulta>
            {result.total > 0 && (
              <ol className="query-list" aria-label="Del más cercano al más lejano">
                {result.collection.features.map(({ properties }) => (
                  <li key={properties.gid}>
                    <span>{properties.nombre || 'Sin nombre'}</span>
                    <span>{properties.distancia_m.toLocaleString('es-EC')} m</span>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
        {point && (
          <button
            type="button"
            className="button button-secondary"
            onClick={handleClear}
          >
            Quitar consulta
          </button>
        )}
      </div>
    </>
  )
}
