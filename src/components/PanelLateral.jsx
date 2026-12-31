import { useRef } from 'react'

export default function PanelLateral({ tabs, activeTab, onTabChange, isOpen }) {
  const buttonRefs = useRef({})

  function handleKeyDown(event) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const index = tabs.findIndex(({ id }) => id === activeTab)
    const next = tabs[(index + step + tabs.length) % tabs.length].id
    onTabChange(next)
    buttonRefs.current[next].focus()
  }

  return (
    <aside
      id="panel-visor"
      className="sidebar"
      data-open={isOpen}
      aria-label="Panel del visor"
    >
      <div className="tab-list" role="tablist" aria-label="Secciones del panel">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            ref={(element) => {
              buttonRefs.current[id] = element
            }}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-controls={`tabpanel-${id}`}
            aria-selected={activeTab === id}
            tabIndex={activeTab === id ? 0 : -1}
            onClick={() => onTabChange(id)}
            onKeyDown={handleKeyDown}
          >
            {label}
          </button>
        ))}
      </div>
      {/* Las pestañas ocultas siguen montadas para conservar su estado. */}
      {tabs.map(({ id, content }) => (
        <div
          key={id}
          className="tab-panel"
          role="tabpanel"
          id={`tabpanel-${id}`}
          aria-labelledby={`tab-${id}`}
          hidden={activeTab !== id}
        >
          {content}
        </div>
      ))}
    </aside>
  )
}
