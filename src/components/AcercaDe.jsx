export default function AcercaDe() {
  return (
    <div className="about">
      <section aria-labelledby="about-heading">
        <h2 className="section-label" id="about-heading">
          Acerca de
        </h2>
        <p>
          Atlas · Ecuador es un visor geográfico para explorar provincias,
          poblados, vías, hospitales de Cuenca y límites provinciales.
        </p>
      </section>
      <section aria-labelledby="help-heading">
        <h2 className="section-label" id="help-heading">
          Cómo usarlo
        </h2>
        <ul>
          <li>En «Capas», elige una tabla y pulsa «Mostrar en el mapa».</li>
          <li>Pulsa una entidad del mapa para ver los campos que marcaste.</li>
          <li>En «Consultas», busca poblados por provincia o por cercanía.</li>
        </ul>
        <p>
          Las entidades y atributos solo se consultan después de elegirlos. Los
          límites provinciales se dibujan simplificados.
        </p>
      </section>
      <section aria-labelledby="sources-heading">
        <h2 className="section-label" id="sources-heading">
          Tecnología y mapas base
        </h2>
        <ul>
          <li>Datos y consultas espaciales: Supabase con PostGIS.</li>
          <li>Mapa: MapLibre GL.</li>
          <li>Mapas base: Esri World Imagery y OpenFreeMap.</li>
        </ul>
      </section>
    </div>
  )
}
