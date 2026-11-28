import { dinero, minutosDesde } from '../../lib/formato'
import type { Mesa, Zona } from '../../lib/tipos'
import { ESTILO_MESA } from './estilos'

/** Vista de lista: más cómoda en el celular. */
export function Lista({ zonas, onElegir }: { zonas: Zona[]; onElegir: (mesa: Mesa) => void }) {
  return (
    <div className="space-y-6">
      {zonas.map((zona) => (
        <section key={zona.id}>
          <h3 className="mb-2 text-sm font-semibold tracking-wide text-stone-500 uppercase">{zona.nombre}</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {zona.mesas.map((mesa) => (
              <button
                key={mesa.id}
                onClick={() => onElegir(mesa)}
                className={`flex min-h-24 flex-col items-start justify-between rounded-2xl p-4 text-left ring-2 active:scale-[0.98] ${
                  ESTILO_MESA[mesa.estado].fondo
                }`}
              >
                <span className="text-2xl font-bold">{mesa.nombre}</span>
                {mesa.cuenta ? (
                  <span className="text-sm">
                    {dinero(mesa.cuenta.total)} · {mesa.cuenta.comensales} pers. · {minutosDesde(mesa.cuenta.abierta_en)} min
                  </span>
                ) : (
                  <span className="text-sm opacity-90">
                    {ESTILO_MESA[mesa.estado].etiqueta} · {mesa.capacidad} pers.
                  </span>
                )}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
