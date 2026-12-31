import { useState } from 'react'
import ConsultaCercania from './ConsultaCercania.jsx'
import ConsultaProvincia from './ConsultaProvincia.jsx'

const TOOLS = [
  { id: 'provincia', label: 'Por provincia' },
  { id: 'cercania', label: 'Por cercanía' },
]

export default function PanelConsultas({
  highlightColor,
  result,
  onResult,
  onPickRequest,
  onPickStart,
  isActive,
}) {
  const [tool, setTool] = useState('provincia')

  function handleToolChange(next) {
    setTool(next)
    onResult(null)
  }

  const Consulta = tool === 'cercania' ? ConsultaCercania : ConsultaProvincia

  return (
    <section className="field-section" aria-labelledby="query-heading">
      <h2 className="section-label" id="query-heading">
        Consultas
      </h2>
      <fieldset className="query-options">
        <legend>Herramienta</legend>
        {TOOLS.map(({ id, label }) => (
          <label key={id}>
            <input
              type="radio"
              name="query-tool"
              checked={tool === id}
              onChange={() => handleToolChange(id)}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <Consulta
        highlightColor={highlightColor}
        result={result?.kind === tool ? result : null}
        onResult={onResult}
        onPickRequest={onPickRequest}
        onPickStart={onPickStart}
        isActive={isActive}
      />
    </section>
  )
}
