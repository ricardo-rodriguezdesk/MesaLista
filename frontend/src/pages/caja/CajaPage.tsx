import { useCallback, useEffect, useState } from 'react'
import { Aviso } from '../../components/Aviso'
import { Modal } from '../../components/Modal'
import { useTiempoReal } from '../../hooks/useTiempoReal'
import { Cargando } from '../../layout/Cargando'
import { api, mensajeDeError } from '../../lib/api'
import { dinero, minutosDesde } from '../../lib/formato'
import type { CuentaEnCurso, Ticket } from '../../lib/tipos'
import { Cobro } from './Cobro'
import { TicketVista } from './TicketVista'

/** Caja: cuentas en curso (primero las que pidieron la cuenta) y cobro. */
export function CajaPage() {
  const [cuentas, setCuentas] = useState<CuentaEnCurso[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [elegida, setElegida] = useState<number | null>(null)
  const [ticket, setTicket] = useState<Ticket | null>(null)

  const cargar = useCallback(async () => {
    try {
      const { data } = await api.get<{ data: CuentaEnCurso[] }>('/cuentas')
      const ordenadas = [...data.data].sort((a, b) => Number(b.estado === 'cuenta_pedida') - Number(a.estado === 'cuenta_pedida'))
      setCuentas(ordenadas)
      setError(null)
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  useTiempoReal(['mesa.actualizada', 'pedido.nuevo'], cargar)

  if (!cuentas) return error ? <Aviso>{error}</Aviso> : <Cargando />

  return (
    <div className="grid gap-4 lg:grid-cols-[20rem_1fr]">
      <section className="no-imprimir space-y-2">
        <h1 className="text-2xl font-bold">Caja</h1>
        {error && <Aviso>{error}</Aviso>}
        {cuentas.length === 0 && <p className="text-stone-500">No hay cuentas abiertas.</p>}
        {cuentas.map((c) => (
          <button
            key={c.id}
            onClick={() => setElegida(c.id)}
            className={`flex w-full items-center justify-between rounded-2xl p-4 text-left ring-1 transition ${
              elegida === c.id ? 'bg-marca-50 ring-2 ring-marca-500' : 'bg-white ring-stone-200'
            }`}
          >
            <div>
              <div className="text-lg font-bold">Mesa {c.mesa.nombre}</div>
              <div className="text-sm text-stone-500">
                {c.mesero} · {minutosDesde(c.abierta_en)} min
              </div>
            </div>
            <div className="text-right">
              <div className="font-semibold">{dinero(c.total)}</div>
              {c.estado === 'cuenta_pedida' && (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-700">Pidió la cuenta</span>
              )}
            </div>
          </button>
        ))}
      </section>

      <section className="no-imprimir rounded-2xl bg-white p-4 ring-1 ring-stone-200">
        {elegida ? (
          <Cobro
            key={elegida}
            cuentaId={elegida}
            onCobrado={(t, quedaPendiente) => {
              setTicket(t)
              if (!quedaPendiente) setElegida(null)
              void cargar()
            }}
          />
        ) : (
          <p className="p-8 text-center text-stone-500">Elige una cuenta para cobrarla.</p>
        )}
      </section>

      <Modal titulo={`Ticket ${ticket?.folio ?? ''}`} abierto={ticket !== null} onCerrar={() => setTicket(null)} ancho="sm">
        {ticket && (
          <>
            <div id="ticket-imprimible">
              <TicketVista ticket={ticket} />
            </div>
            <div className="no-imprimir mt-4 grid grid-cols-2 gap-2">
              <button onClick={() => window.print()} className="h-12 rounded-xl bg-stone-900 font-semibold text-white">
                Imprimir
              </button>
              <button onClick={() => setTicket(null)} className="h-12 rounded-xl ring-1 ring-stone-300">
                Listo
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  )
}
