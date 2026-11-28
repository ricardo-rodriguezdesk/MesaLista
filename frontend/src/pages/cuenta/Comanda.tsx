import { useEffect, useMemo, useState } from 'react'
import { Aviso } from '../../components/Aviso'
import { Cargando } from '../../layout/Cargando'
import { api, mensajeDeError } from '../../lib/api'
import { dinero } from '../../lib/formato'
import type { Categoria, Cuenta, Producto } from '../../lib/tipos'

interface Linea {
  clave: number
  producto: Producto
  cantidad: number
  notas: string
  comensal: number | null
}

let menuEnMemoria: Categoria[] | null = null

/**
 * Toma de comanda (RF-07): el mesero elige platillos del menú con toques grandes,
 * ajusta cantidades, agrega notas ("sin cebolla") y la envía a cocina.
 */
export function Comanda({ cuenta, onEnviada }: { cuenta: Cuenta; onEnviada: (c: Cuenta) => void }) {
  const [menu, setMenu] = useState<Categoria[] | null>(menuEnMemoria)
  const [categoriaId, setCategoriaId] = useState<number | null>(menuEnMemoria?.[0]?.id ?? null)
  const [lineas, setLineas] = useState<Linea[]>([])
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    api
      .get<{ data: Categoria[] }>('/menu')
      .then(({ data }) => {
        menuEnMemoria = data.data
        setMenu(data.data)
        setCategoriaId((actual) => actual ?? data.data[0]?.id ?? null)
      })
      .catch((e) => setError(mensajeDeError(e)))
  }, [])

  const categoria = menu?.find((c) => c.id === categoriaId)
  const total = useMemo(() => lineas.reduce((suma, l) => suma + l.producto.precio * l.cantidad, 0), [lineas])

  function agregar(producto: Producto) {
    setLineas((actuales) => {
      // Si ya está sin notas, solo aumenta la cantidad
      const existente = actuales.find((l) => l.producto.id === producto.id && !l.notas && l.comensal === null)
      if (existente) {
        return actuales.map((l) => (l === existente ? { ...l, cantidad: Math.min(99, l.cantidad + 1) } : l))
      }
      return [...actuales, { clave: Date.now() + Math.random(), producto, cantidad: 1, notas: '', comensal: null }]
    })
  }

  function cambiar(clave: number, cambios: Partial<Linea>) {
    setLineas((actuales) =>
      actuales.flatMap((l) => {
        if (l.clave !== clave) return [l]
        const nueva = { ...l, ...cambios }
        return nueva.cantidad <= 0 ? [] : [nueva]
      }),
    )
  }

  async function enviar() {
    setEnviando(true)
    setError(null)
    try {
      const { data } = await api.post<{ data: Cuenta }>(`/cuentas/${cuenta.id}/platillos`, {
        platillos: lineas.map((l) => ({
          producto_id: l.producto.id,
          cantidad: l.cantidad,
          notas: l.notas.trim() || null,
          comensal: l.comensal,
        })),
      })
      setLineas([])
      onEnviada(data.data)
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setEnviando(false)
    }
  }

  if (!menu) return error ? <Aviso>{error}</Aviso> : <Cargando texto="Cargando menú…" />

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
      <div>
        <div className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
          {menu.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategoriaId(c.id)}
              className={`rounded-full px-4 py-2.5 text-sm font-medium whitespace-nowrap ${
                c.id === categoriaId ? 'bg-stone-900 text-white' : 'bg-white text-stone-700 ring-1 ring-stone-200'
              }`}
            >
              {c.nombre}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {categoria?.productos.map((p) => (
            <button
              key={p.id}
              onClick={() => agregar(p)}
              className="flex min-h-24 flex-col justify-between rounded-2xl bg-white p-3 text-left ring-1 ring-stone-200 active:scale-[0.98] active:bg-marca-50"
            >
              <span className="font-medium leading-snug">{p.nombre}</span>
              <span className="mt-2 text-sm text-stone-500">{dinero(p.precio)}</span>
            </button>
          ))}
        </div>
      </div>

      <aside className="rounded-2xl bg-white p-4 ring-1 ring-stone-200 lg:sticky lg:top-20 lg:self-start">
        <h3 className="font-semibold">Comanda nueva</h3>
        {lineas.length === 0 ? (
          <p className="mt-2 text-sm text-stone-500">Toca un platillo para agregarlo.</p>
        ) : (
          <ul className="mt-3 divide-y divide-stone-100">
            {lineas.map((l) => (
              <li key={l.clave} className="space-y-2 py-3">
                <div className="flex items-center gap-2">
                  <span className="flex-1 text-sm font-medium">{l.producto.nombre}</span>
                  <button onClick={() => cambiar(l.clave, { cantidad: l.cantidad - 1 })} className="size-9 rounded-lg bg-stone-100 font-bold">
                    −
                  </button>
                  <span className="w-6 text-center font-semibold">{l.cantidad}</span>
                  <button onClick={() => cambiar(l.clave, { cantidad: Math.min(99, l.cantidad + 1) })} className="size-9 rounded-lg bg-stone-100 font-bold">
                    +
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    value={l.notas}
                    onChange={(e) => cambiar(l.clave, { notas: e.target.value })}
                    maxLength={255}
                    placeholder="Notas (ej. sin cebolla)"
                    className="min-w-0 flex-1 rounded-lg border border-stone-200 px-3 py-2 text-sm outline-none focus:border-marca-500"
                  />
                  <select
                    value={l.comensal ?? ''}
                    onChange={(e) => cambiar(l.clave, { comensal: e.target.value ? Number(e.target.value) : null })}
                    className="rounded-lg border border-stone-200 px-2 text-sm"
                    aria-label="Comensal"
                  >
                    <option value="">Mesa</option>
                    {Array.from({ length: cuenta.comensales }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        Pers. {i + 1}
                      </option>
                    ))}
                  </select>
                </div>
              </li>
            ))}
          </ul>
        )}

        {error && (
          <div className="mt-3">
            <Aviso>{error}</Aviso>
          </div>
        )}

        <button
          onClick={enviar}
          disabled={lineas.length === 0 || enviando}
          className="mt-4 h-14 w-full rounded-xl bg-marca-600 text-lg font-semibold text-white active:bg-marca-700 disabled:opacity-50"
        >
          {enviando ? 'Enviando…' : `Enviar a cocina · ${dinero(total)}`}
        </button>
      </aside>
    </div>
  )
}
