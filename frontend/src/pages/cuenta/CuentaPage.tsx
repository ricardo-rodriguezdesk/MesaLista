import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAuth } from '../../auth/AuthContext'
import { Aviso } from '../../components/Aviso'
import { Modal } from '../../components/Modal'
import { useTiempoReal } from '../../hooks/useTiempoReal'
import { Cargando } from '../../layout/Cargando'
import { api, mensajeDeError } from '../../lib/api'
import { dinero, hora, minutosDesde } from '../../lib/formato'
import type { Cuenta, Platillo } from '../../lib/tipos'
import { Comanda } from './Comanda'
import { ESTILO_PLATILLO } from './estilos'

export function CuentaPage() {
  const { id } = useParams()
  const navegar = useNavigate()
  const { usuario } = useAuth()
  const [cuenta, setCuenta] = useState<Cuenta | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tomandoComanda, setTomandoComanda] = useState(false)
  const [cancelando, setCancelando] = useState<Platillo | 'mesa' | null>(null)

  const cargar = useCallback(async () => {
    try {
      const { data } = await api.get<{ data: Cuenta }>(`/cuentas/${id}`)
      setCuenta(data.data)
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }, [id])

  useEffect(() => {
    void cargar()
  }, [cargar])

  // La cocina avanza los platillos: se ve "Preparando" o "Listo" sin recargar
  useTiempoReal(['pedido.actualizado', 'mesa.actualizada'], cargar)

  async function accion(peticion: () => Promise<{ data: { data: Cuenta } }>) {
    setError(null)
    try {
      const { data } = await peticion()
      setCuenta(data.data)
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }

  async function entregar(platillo: Platillo) {
    setError(null)
    try {
      await api.patch(`/platillos/${platillo.id}/entregar`)
      await cargar()
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }

  if (!cuenta) return error ? <Aviso>{error}</Aviso> : <Cargando />

  const activa = cuenta.estado === 'abierta' || cuenta.estado === 'cuenta_pedida'
  const activos = cuenta.platillos.filter((p) => p.estado !== 'cancelado')
  const listos = activos.filter((p) => p.estado === 'listo').length
  const esAdmin = usuario?.rol === 'administrador'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start gap-3">
        <Link to="/mesas" className="rounded-lg px-3 py-2 text-stone-600 ring-1 ring-stone-300 hover:bg-white">
          ← Mesas
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Mesa {cuenta.mesa.nombre}</h1>
          <p className="text-sm text-stone-500">
            {cuenta.comensales} personas · {cuenta.mesero} · abierta a las {hora(cuenta.abierta_en)} ({minutosDesde(cuenta.abierta_en)} min)
          </p>
        </div>
        {cuenta.estado === 'cuenta_pedida' && (
          <span className="rounded-full bg-rose-100 px-3 py-1.5 text-sm font-medium text-rose-700">Cuenta pedida</span>
        )}
        {!activa && <span className="rounded-full bg-stone-200 px-3 py-1.5 text-sm font-medium">Cuenta {cuenta.estado}</span>}
      </div>

      {error && <Aviso>{error}</Aviso>}
      {listos > 0 && <Aviso tipo="exito">Hay {listos} platillo(s) listo(s) para llevar a la mesa.</Aviso>}

      {tomandoComanda ? (
        <div className="space-y-3">
          <button onClick={() => setTomandoComanda(false)} className="text-sm font-medium text-marca-700">
            ← Volver a la cuenta
          </button>
          <Comanda
            cuenta={cuenta}
            onEnviada={(c) => {
              setCuenta(c)
              setTomandoComanda(false)
            }}
          />
        </div>
      ) : (
        <>
          <section className="rounded-2xl bg-white ring-1 ring-stone-200">
            {cuenta.platillos.length === 0 ? (
              <p className="p-6 text-center text-stone-500">Todavía no hay platillos. Toma la primera comanda.</p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {cuenta.platillos.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 p-4">
                    <span className="w-8 text-center text-lg font-semibold">{p.cantidad}×</span>
                    <div className="min-w-0 flex-1">
                      <div className={`font-medium ${p.estado === 'cancelado' ? 'text-stone-400 line-through' : ''}`}>{p.producto}</div>
                      <div className="text-sm text-stone-500">
                        {p.notas && <span className="mr-2 font-medium text-amber-700">“{p.notas}”</span>}
                        {p.comensal && <span className="mr-2">Pers. {p.comensal}</span>}
                        {dinero(p.importe)}
                      </div>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${ESTILO_PLATILLO[p.estado].clase}`}>
                      {ESTILO_PLATILLO[p.estado].texto}
                    </span>
                    {activa && p.estado === 'listo' && (
                      <button onClick={() => entregar(p)} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white">
                        Entregar
                      </button>
                    )}
                    {activa && p.ticket_id === null && (p.estado === 'pendiente' || (esAdmin && p.estado !== 'cancelado')) && (
                      <button onClick={() => setCancelando(p)} className="rounded-lg px-3 py-2 text-sm text-red-600 ring-1 ring-red-200">
                        Cancelar
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <div className="space-y-1 border-t border-stone-200 p-4 text-sm">
              <div className="flex justify-between text-stone-500">
                <span>Subtotal</span>
                <span>{dinero(cuenta.subtotal)}</span>
              </div>
              <div className="flex justify-between text-stone-500">
                <span>IVA (16 %)</span>
                <span>{dinero(cuenta.iva)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span>{dinero(cuenta.total)}</span>
              </div>
            </div>
          </section>

          {activa && (
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                onClick={() => setTomandoComanda(true)}
                className="h-14 rounded-xl bg-marca-600 text-lg font-semibold text-white active:bg-marca-700"
              >
                + Agregar platillos
              </button>
              {cuenta.estado === 'abierta' && activos.length > 0 && (
                <button
                  onClick={() => accion(() => api.post(`/cuentas/${cuenta.id}/pedir-cuenta`))}
                  className="h-14 rounded-xl bg-rose-600 text-lg font-semibold text-white active:bg-rose-700"
                >
                  Pedir la cuenta
                </button>
              )}
              {activos.length === 0 && (
                <button onClick={() => setCancelando('mesa')} className="h-14 rounded-xl text-red-600 ring-1 ring-red-200">
                  Cancelar mesa (abierta por error)
                </button>
              )}
            </div>
          )}
        </>
      )}

      <Cancelar
        objetivo={cancelando}
        onCerrar={() => setCancelando(null)}
        onConfirmar={async (motivo) => {
          if (cancelando === 'mesa') {
            await api.post(`/cuentas/${cuenta.id}/cancelar`, { motivo })
            navegar('/mesas')
          } else if (cancelando) {
            const { data } = await api.post<{ data: Cuenta }>(`/platillos/${cancelando.id}/cancelar`, { motivo })
            setCuenta(data.data)
          }
          setCancelando(null)
        }}
      />
    </div>
  )
}

function Cancelar({
  objetivo,
  onCerrar,
  onConfirmar,
}: {
  objetivo: Platillo | 'mesa' | null
  onCerrar: () => void
  onConfirmar: (motivo: string) => Promise<void>
}) {
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    setMotivo('')
    setError(null)
  }, [objetivo])

  const titulo = objetivo === 'mesa' ? 'Cancelar mesa' : `Cancelar ${objetivo?.cantidad ?? ''}× ${objetivo?.producto ?? ''}`

  async function confirmar() {
    setEnviando(true)
    try {
      await onConfirmar(motivo)
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal titulo={titulo} abierto={objetivo !== null} onCerrar={onCerrar} ancho="sm">
      <label className="block text-sm font-medium text-stone-700">
        Motivo (queda registrado en la bitácora)
        <textarea
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          rows={3}
          maxLength={255}
          className="mt-1 w-full rounded-xl border border-stone-300 p-3 outline-none focus:border-marca-500"
          placeholder="Ej. el cliente cambió de opinión"
        />
      </label>
      {error && (
        <div className="mt-3">
          <Aviso>{error}</Aviso>
        </div>
      )}
      <button
        onClick={confirmar}
        disabled={enviando || motivo.trim().length < 3}
        className="mt-4 h-12 w-full rounded-xl bg-red-600 font-semibold text-white disabled:opacity-50"
      >
        {enviando ? 'Cancelando…' : 'Confirmar cancelación'}
      </button>
    </Modal>
  )
}
