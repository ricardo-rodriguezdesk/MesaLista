import { useLayoutEffect, useRef, useState } from 'react'
import { dinero } from '../../lib/formato'
import type { Mesa, Zona } from '../../lib/tipos'
import { ESTILO_MESA, ESTILO_ZONA } from './estilos'

/**
 * Croquis del restaurante dibujado con las posiciones guardadas en la API.
 * Se escala para caber en el ancho de la pantalla (computadora, tablet o celular).
 */
export function Plano({ zonas, onElegir }: { zonas: Zona[]; onElegir: (mesa: Mesa) => void }) {
  const contenedor = useRef<HTMLDivElement>(null)
  const [escala, setEscala] = useState(1)

  const ancho = Math.max(...zonas.map((z) => z.x + z.ancho), 1) + 20
  const alto = Math.max(...zonas.map((z) => z.y + z.alto), 1) + 20

  useLayoutEffect(() => {
    const elemento = contenedor.current
    if (!elemento) return
    const medir = () => setEscala(Math.min(1.4, elemento.clientWidth / ancho))
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [ancho])

  return (
    <div ref={contenedor} className="w-full overflow-hidden rounded-2xl bg-stone-50 ring-1 ring-stone-200">
      <div style={{ height: alto * escala }}>
        <div className="relative origin-top-left" style={{ width: ancho, height: alto, transform: `scale(${escala})` }}>
          {zonas.map((zona) => (
            <div
              key={zona.id}
              className={`absolute rounded-xl border border-stone-300 ${ESTILO_ZONA[zona.tipo] ?? 'bg-white'}`}
              style={{ left: zona.x, top: zona.y, width: zona.ancho, height: zona.alto }}
            >
              <span className="absolute top-2 left-3 text-sm font-semibold text-stone-500">{zona.nombre}</span>
            </div>
          ))}

          {zonas.flatMap((zona) =>
            zona.mesas.map((mesa) => (
              <button
                key={mesa.id}
                onClick={() => onElegir(mesa)}
                className={`absolute flex flex-col items-center justify-center shadow-sm ring-2 transition active:scale-95 ${
                  ESTILO_MESA[mesa.estado].fondo
                } ${mesa.forma === 'redonda' ? 'rounded-full' : 'rounded-xl'}`}
                style={{
                  left: mesa.x,
                  top: mesa.y,
                  width: mesa.ancho,
                  height: mesa.alto,
                  transform: mesa.rotacion ? `rotate(${mesa.rotacion}deg)` : undefined,
                }}
              >
                <span className="text-lg leading-none font-bold">{mesa.nombre}</span>
                {mesa.cuenta ? (
                  <span className="mt-1 text-xs leading-none font-medium">{dinero(mesa.cuenta.total)}</span>
                ) : (
                  <span className="mt-1 text-xs leading-none opacity-80">{mesa.capacidad} pers.</span>
                )}
              </button>
            )),
          )}
        </div>
      </div>
    </div>
  )
}
