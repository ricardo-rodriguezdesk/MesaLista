import { useCallback, useEffect, useMemo, useState } from 'react'
import { Aviso } from '../../components/Aviso'
import { useTiempoReal } from '../../hooks/useTiempoReal'
import { Cargando } from '../../layout/Cargando'
import { api, mensajeDeError } from '../../lib/api'
import { minutosDesde } from '../../lib/formato'
import { tiempoRealDisponible } from '../../lib/tiempoReal'
import type { PedidoCocina } from '../../lib/tipos'

interface Comanda {
  cuentaId: number
  mesa: string | null
  mesero: string | null
  desde: string | null
  platillos: PedidoCocina[]
}

/** Color según el tiempo de espera: verde, ámbar (más de 10 min) o rojo (más de 20 min). */
function colorEspera(minutos: number): string {
  if (minutos >= 20) return 'bg-red-600 text-white'
  if (minutos >= 10) return 'bg-amber-400 text-amber-950'
  return 'bg-emerald-600 text-white'
}

/**
 * Pantalla de cocina (RF-08): pedidos en orden de llegada, agrupados por mesa.
 * Los pedidos nuevos aparecen solos y se marcan con un toque.
 */
export function CocinaPage() {
  const [pedidos, setPedidos] = useState<PedidoCocina[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [, setReloj] = useState(0)

  const cargar = useCallback(async () => {
    try {
      const { data } = await api.get<{ data: PedidoCocina[] }>('/cocina/pedidos')
      setPedidos(data.data)
      setError(null)
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }, [])

  useEffect(() => {
    void cargar()
    // Actualiza los minutos de espera cada 30 segundos
    const intervalo = setInterval(() => setReloj((r) => r + 1), 30000)
    return () => clearInterval(intervalo)
  }, [cargar])

  useTiempoReal(['pedido.nuevo', 'pedido.actualizado'], cargar)

  const comandas = useMemo<Comanda[]>(() => {
    const grupos = new Map<number, Comanda>()
    for (const p of pedidos ?? []) {
      const grupo = grupos.get(p.cuenta_id) ?? {
        cuentaId: p.cuenta_id,
        mesa: p.mesa,
        mesero: p.mesero,
        desde: p.enviado_en,
        platillos: [],
      }
      grupo.platillos.push(p)
      grupos.set(p.cuenta_id, grupo)
    }
    return [...grupos.values()]
  }, [pedidos])

  async function avanzar(pedido: PedidoCocina) {
    const estado = pedido.estado === 'pendiente' ? 'preparando' : 'listo'
    // Respuesta inmediata en pantalla; si falla, se recarga
    setPedidos((actuales) =>
      estado === 'listo'
        ? (actuales ?? []).filter((p) => p.id !== pedido.id)
        : (actuales ?? []).map((p) => (p.id === pedido.id ? { ...p, estado } : p)),
    )
    try {
      await api.patch(`/cocina/pedidos/${pedido.id}`, { estado })
    } catch (e) {
      setError(mensajeDeError(e))
      void cargar()
    }
  }

  if (!pedidos) return error ? <Aviso>{error}</Aviso> : <Cargando />

  return (
    <div className="space-y-4">
      <div className="flex items-end gap-3">
        <div>
          <h1 className="text-2xl font-bold">Cocina</h1>
          <p className="text-sm text-stone-500">
            {pedidos.length} platillo(s) pendiente(s)
            {tiempoRealDisponible && <span className="ml-2 text-emerald-600">● En vivo</span>}
          </p>
        </div>
      </div>

      {error && <Aviso>{error}</Aviso>}

      {comandas.length === 0 ? (
        <div className="rounded-2xl bg-white p-12 text-center text-stone-500 ring-1 ring-stone-200">
          No hay pedidos pendientes. 🎉
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {comandas.map((comanda) => {
            const minutos = minutosDesde(comanda.desde)
            return (
              <article key={comanda.cuentaId} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-stone-200">
                <header className={`flex items-center justify-between px-4 py-3 ${colorEspera(minutos)}`}>
                  <span className="text-xl font-bold">Mesa {comanda.mesa}</span>
                  <span className="text-sm font-medium">
                    {comanda.mesero} · {minutos} min
                  </span>
                </header>
                <ul className="divide-y divide-stone-100">
                  {comanda.platillos.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 p-3">
                      <span className="text-2xl font-bold">{p.cantidad}</span>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold">{p.producto}</div>
                        {p.notas && <div className="text-sm font-semibold text-red-700 uppercase">⚠ {p.notas}</div>}
                        {p.comensal && <div className="text-xs text-stone-500">Persona {p.comensal}</div>}
                      </div>
                      <button
                        onClick={() => avanzar(p)}
                        className={`h-14 min-w-28 rounded-xl px-4 font-semibold text-white active:scale-95 ${
                          p.estado === 'pendiente' ? 'bg-stone-800' : 'bg-emerald-600'
                        }`}
                      >
                        {p.estado === 'pendiente' ? 'Preparar' : '✓ Listo'}
                      </button>
                    </li>
                  ))}
                </ul>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
