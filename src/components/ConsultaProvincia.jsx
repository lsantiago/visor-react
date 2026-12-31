import { useEffect, useRef, useState } from 'react'
import { fetchPobladosEnProvincia, fetchProvincias } from '../lib/consultas.js'
import { isSupabaseConfigured } from '../lib/supabase.js'
import ResultadoConsulta from './ResultadoConsulta.jsx'

export default function ConsultaProvincia({ highlightColor, result, onResult }) {
  const [provincias, setProvincias] = useState([])
  const [selectedGid, setSelectedGid] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const requestRef = useRef(0)

  useEffect(() => {
    // Al cambiar de herramienta se descarta la consulta pendiente.
    const requests = requestRef
    if (isSupabaseConfigured) {
      fetchProvincias()
        .then(setProvincias)
        .catch((reason) =>
          setError(`No se pudo cargar la lista de provincias. ${reason.message}`),
        )
    }
    return () => {
      requests.current += 1
    }
  }, [])

  async function handleSelect(value) {
    const requestId = ++requestRef.current
    setSelectedGid(value)
    setError('')
    onResult(null)
    setIsLoading(Boolean(value))
    if (!value) return

    const { provincia } = provincias.find(({ gid }) => String(gid) === value)
    try {
      const data = await fetchPobladosEnProvincia(Number(value))
      if (requestId === requestRef.current) {
        onResult({ kind: 'provincia', provincia, ...data })
      }
    } catch (reason) {
      if (requestId === requestRef.current) {
        setError(`No se pudo consultar. ${reason.message}`)
      }
    } finally {
      if (requestId === requestRef.current) setIsLoading(false)
    }
  }

  return (
    <>
      <div className="field">
        <label htmlFor="query-province">Poblados dentro de una provincia</label>
        <select
          id="query-province"
          value={selectedGid}
          disabled={provincias.length === 0}
          onChange={(event) => handleSelect(event.target.value)}
        >
          <option value="">Elige una provincia…</option>
          {provincias.map(({ gid, provincia }) => (
            <option key={gid} value={gid}>
              {provincia}
            </option>
          ))}
        </select>
      </div>
      <div className="query-status" role="status">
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
              poblados en {result.provincia}
            </ResultadoConsulta>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => handleSelect('')}
            >
              Quitar consulta
            </button>
          </>
        )}
      </div>
    </>
  )
}
