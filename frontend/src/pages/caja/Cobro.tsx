import { useCallback, useEffect, useMemo, useState } from 'react'
import { Aviso } from '../../components/Aviso'
import { Cargando } from '../../layout/Cargando'
import { api, mensajeDeError } from '../../lib/api'
import { dinero } from '../../lib/formato'
import type { Division, MetodoPago, Ticket } from '../../lib/tipos'

interface PagoForm {
  metodo: MetodoPago
  monto: string
  recibido: string
}

const METODOS: { valor: MetodoPago; texto: string }[] = [
  { valor: 'efectivo', texto: 'Efectivo' },
  { valor: 'tarjeta', texto: 'Tarjeta' },
  { valor: 'transferencia', texto: 'Transferencia' },
]

const PROPINAS = [0, 10, 15]

const centavos = (texto: string): number => Math.round((Number.parseFloat(texto) || 0) * 100)
const pesos = (cent: number): string => (cent / 100).toFixed(2)

/**
 * Cobro de una cuenta (RF-09): dividir por comensal, propina,
 * uno o varios métodos de pago y ticket con folio.
 */
export function Cobro({ cuentaId, onCobrado }: { cuentaId: number; onCobrado: (ticket: Ticket, quedaPendiente: boolean) => void }) {
  const [division, setDivision] = useState<Division | null>(null)
  const [seleccion, setSeleccion] = useState<Set<number>>(new Set())
  const [propinaPct, setPropinaPct] = useState<number | null>(0)
  const [propinaOtra, setPropinaOtra] = useState('')
  const [pagos, setPagos] = useState<PagoForm[]>([{ metodo: 'efectivo', monto: '', recibido: '' }])
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const cargar = useCallback(async () => {
    try {
      const { data } = await api.get<{ data: Division }>(`/cuentas/${cuentaId}/division`)
      setDivision(data.data)
      setSeleccion(new Set(data.data.comensales.flatMap((g) => g.platillos.map((p) => p.id))))
      setError(null)
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }, [cuentaId])

  useEffect(() => {
    setDivision(null)
    setPagos([{ metodo: 'efectivo', monto: '', recibido: '' }])
    setPropinaPct(0)
    void cargar()
  }, [cargar])

  const todos = useMemo(() => division?.comensales.flatMap((g) => g.platillos) ?? [], [division])
  const consumo = todos.filter((p) => seleccion.has(p.id)).reduce((s, p) => s + Math.round(p.importe * 100), 0)
  const propina = propinaPct === null ? centavos(propinaOtra) : Math.round((consumo * propinaPct) / 100)
  const aPagar = consumo + propina

  // El último método de pago siempre cubre lo que falta: el cajero solo escribe
  // cuánto va en los anteriores (ej. $100 en efectivo y el resto con tarjeta).
  const ultimo = pagos.length - 1
  const previos = pagos.slice(0, ultimo).reduce((s, p) => s + centavos(p.monto), 0)
  const resto = aPagar - previos
  const montos = pagos.map((p, i) => (i === ultimo ? resto : centavos(p.monto)))

  // Efectivo: "Paga con" es el billete que entrega el cliente; si es menor a lo que se cobra, no alcanza
  const noAlcanza = (p: PagoForm, i: number) =>
    p.metodo === 'efectivo' && p.recibido !== '' && centavos(p.recibido) < montos[i]

  const problema = pagos.some(noAlcanza)
    ? 'El efectivo con el que paga el cliente no alcanza para lo que se le cobra'
    : resto < 0
      ? `Los pagos superan el total por ${dinero(-resto / 100)}`
      : montos.some((m, i) => i < ultimo && m <= 0)
        ? 'Escribe el monto de cada método de pago'
        : resto === 0 && pagos.length > 1
          ? 'El último método de pago quedó en $0.00; quítalo'
          : null

  function alternar(ids: number[]) {
    setSeleccion((actual) => {
      const nueva = new Set(actual)
      const todosMarcados = ids.every((id) => nueva.has(id))
      ids.forEach((id) => (todosMarcados ? nueva.delete(id) : nueva.add(id)))
      return nueva
    })
  }

  function cambiarPago(i: number, cambios: Partial<PagoForm>) {
    setPagos((actuales) => actuales.map((p, j) => (j === i ? { ...p, ...cambios } : p)))
  }

  async function cobrar() {
    setEnviando(true)
    setError(null)
    try {
      const esTodo = seleccion.size === todos.length
      const { data } = await api.post<{ data: Ticket }>(`/cuentas/${cuentaId}/cobrar`, {
        ...(esTodo ? {} : { platillos: [...seleccion] }),
        propina: Number(pesos(propina)),
        pagos: pagos.map((p, i) => ({
          metodo: p.metodo,
          monto: montos[i] / 100,
          ...(p.metodo === 'efectivo' ? { recibido: p.recibido ? centavos(p.recibido) / 100 : montos[i] / 100 } : {}),
        })),
      })
      onCobrado(data.data, !esTodo)
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setEnviando(false)
    }
  }

  if (!division) return error ? <Aviso>{error}</Aviso> : <Cargando />

  if (todos.length === 0) return <Aviso tipo="info">Esta cuenta no tiene platillos por cobrar.</Aviso>

  const dividida = division.comensales.length > 1 || division.comensales[0]?.comensal !== null

  return (
    <div className="space-y-5">
      <section>
        <h3 className="mb-2 font-semibold">¿Qué se cobra?</h3>
        <div className="space-y-3">
          {division.comensales.map((grupo) => {
            const ids = grupo.platillos.map((p) => p.id)
            const marcado = ids.every((id) => seleccion.has(id))
            return (
              <div key={grupo.comensal ?? 0} className="rounded-xl ring-1 ring-stone-200">
                {dividida && (
                  <button
                    onClick={() => alternar(ids)}
                    className={`flex w-full items-center justify-between rounded-t-xl px-4 py-2.5 text-left font-medium ${
                      marcado ? 'bg-marca-50 text-marca-700' : 'bg-stone-50'
                    }`}
                  >
                    <span>
                      {marcado ? '☑' : '☐'} {grupo.comensal ? `Persona ${grupo.comensal}` : 'Para la mesa'}
                    </span>
                    <span>{dinero(grupo.total)}</span>
                  </button>
                )}
                <ul className="divide-y divide-stone-100">
                  {grupo.platillos.map((p) => (
                    <li key={p.id}>
                      <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5">
                        <input
                          type="checkbox"
                          checked={seleccion.has(p.id)}
                          onChange={() => alternar([p.id])}
                          className="size-5 accent-marca-600"
                        />
                        <span className="flex-1">
                          {p.cantidad}× {p.producto}
                        </span>
                        <span>{dinero(p.importe)}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </section>

      <section>
        <h3 className="mb-2 font-semibold">Propina</h3>
        <div className="flex flex-wrap gap-2">
          {PROPINAS.map((pct) => (
            <button
              key={pct}
              onClick={() => setPropinaPct(pct)}
              className={`h-11 rounded-xl px-4 font-medium ${propinaPct === pct ? 'bg-stone-900 text-white' : 'bg-white ring-1 ring-stone-300'}`}
            >
              {pct === 0 ? 'Sin propina' : `${pct} %`}
            </button>
          ))}
          <input
            inputMode="decimal"
            placeholder="Otra $"
            value={propinaPct === null ? propinaOtra : ''}
            onFocus={() => setPropinaPct(null)}
            onChange={(e) => setPropinaOtra(e.target.value)}
            className={`h-11 w-28 rounded-xl px-3 ring-1 ${propinaPct === null ? 'ring-stone-900' : 'ring-stone-300'}`}
          />
        </div>
      </section>

      <section>
        <h3 className="mb-2 font-semibold">Pago</h3>
        <div className="space-y-3">
          {pagos.map((pago, i) => {
            const esUltimo = i === ultimo
            const cambio = pago.metodo === 'efectivo' && pago.recibido !== '' ? centavos(pago.recibido) - montos[i] : 0
            return (
              <div key={i} className="space-y-2 rounded-xl bg-stone-50 p-3 ring-1 ring-stone-200">
                <div className="flex gap-2">
                  {METODOS.map((m) => (
                    <button
                      key={m.valor}
                      onClick={() => cambiarPago(i, { metodo: m.valor })}
                      className={`h-10 flex-1 rounded-lg text-sm font-medium ${
                        pago.metodo === m.valor ? 'bg-marca-600 text-white' : 'bg-white ring-1 ring-stone-300'
                      }`}
                    >
                      {m.texto}
                    </button>
                  ))}
                  {pagos.length > 1 && (
                    <button onClick={() => setPagos((a) => a.filter((_, j) => j !== i))} className="px-2 text-stone-400" aria-label="Quitar pago">
                      ✕
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <label className="flex items-center gap-2">
                    Cobrar $
                    {esUltimo ? (
                      <span className="flex h-10 w-28 items-center rounded-lg bg-stone-100 px-3 font-medium ring-1 ring-stone-200">
                        {pesos(Math.max(resto, 0))}
                      </span>
                    ) : (
                      <input
                        inputMode="decimal"
                        autoFocus
                        value={pago.monto}
                        placeholder="0.00"
                        onChange={(e) => cambiarPago(i, { monto: e.target.value })}
                        className="h-10 w-28 rounded-lg bg-white px-3 ring-1 ring-stone-300"
                      />
                    )}
                  </label>
                  {esUltimo && pagos.length > 1 && <span className="text-stone-500">(lo que falta)</span>}
                  {pago.metodo === 'efectivo' && (
                    <label className="flex items-center gap-2">
                      Paga con $
                      <input
                        inputMode="decimal"
                        value={pago.recibido}
                        placeholder="Opcional"
                        onChange={(e) => cambiarPago(i, { recibido: e.target.value })}
                        className="h-10 w-28 rounded-lg bg-white px-3 ring-1 ring-stone-300"
                      />
                    </label>
                  )}
                  {cambio > 0 && <span className="font-semibold text-emerald-700">Cambio {dinero(cambio / 100)}</span>}
                  {noAlcanza(pago, i) && (
                    <span className="font-semibold text-red-600">No alcanza: faltan {dinero(-cambio / 100)}</span>
                  )}
                </div>
              </div>
            )
          })}
          {pagos.length < 5 && (
            <button
              onClick={() =>
                // El pago que era el último deja de cubrir el total: el cajero escribe su monto
                setPagos((a) => [
                  ...a.map((p, j) => (j === a.length - 1 ? { ...p, monto: '' } : p)),
                  { metodo: a[a.length - 1].metodo === 'tarjeta' ? 'efectivo' : 'tarjeta', monto: '', recibido: '' },
                ])
              }
              className="text-sm font-medium text-marca-700"
            >
              + Agregar otro método de pago
            </button>
          )}
        </div>
      </section>

      <section className="space-y-1 rounded-xl bg-white p-4 ring-1 ring-stone-200">
        <div className="flex justify-between text-stone-600">
          <span>Consumo</span>
          <span>{dinero(consumo / 100)}</span>
        </div>
        <div className="flex justify-between text-stone-600">
          <span>Propina</span>
          <span>{dinero(propina / 100)}</span>
        </div>
        <div className="flex justify-between text-xl font-bold">
          <span>A pagar</span>
          <span>{dinero(aPagar / 100)}</span>
        </div>
        {problema && <p className="text-sm font-medium text-red-600">{problema}</p>}
      </section>

      {error && <Aviso>{error}</Aviso>}

      <button
        onClick={cobrar}
        disabled={enviando || consumo === 0 || problema !== null}
        className="h-14 w-full rounded-xl bg-emerald-600 text-lg font-semibold text-white active:bg-emerald-700 disabled:opacity-50"
      >
        {enviando ? 'Cobrando…' : `Cobrar ${dinero(aPagar / 100)}`}
      </button>
    </div>
  )
}
