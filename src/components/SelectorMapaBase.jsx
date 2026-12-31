const OPTIONS = [
  { id: 'esri', label: 'Satélite' },
  { id: 'liberty', label: 'Calles' },
]

export default function SelectorMapaBase({ value, onChange }) {
  return (
    <div className="basemap-switch" role="group" aria-label="Mapa base">
      {OPTIONS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
