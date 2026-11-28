import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Aviso } from '../../components/Aviso'
import { Modal } from '../../components/Modal'
import { useTiempoReal } from '../../hooks/useTiempoReal'
import { Cargando } from '../../layout/Cargando'
import { api, mensajeDeError } from '../../lib/api'
import { tiempoRealDisponible } from '../../lib/tiempoReal'
import type { Cuenta, Mesa, Zona } from '../../lib/tipos'
import { ESTILO_MESA } from './estilos'
import { Lista } from './Lista'
import { Plano } from './Plano'

type Vista = 'plano' | 'lista'

export function MesasPage() {
  const navegar = useNavigate()
  const [zonas, setZonas] = useState<Zona[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [vista, setVista] = useState<Vista>(() => (window.innerWidth < 640 ? 'lista' : 'plano'))
  const [mesaAbrir, setMesaAbrir] = useState<Mesa | null>(null)

  const cargar = useCallback(async () => {
    try {
      const { data } = await api.get<{ data: Zona[] }>('/croquis')
      setZonas(data.data)
      setError(null)
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  // El croquis se actualiza solo cuando otra persona abre, cobra o cambia una mesa
  useTiempoReal(['mesa.actualizada', 'croquis.actualizado', 'pedido.nuevo'], cargar)

  function elegir(mesa: Mesa) {
    if (mesa.cuenta) navegar(`/cuentas/${mesa.cuenta.id}`)
    else if (mesa.estado === 'libre') setMesaAbrir(mesa)
  }

  if (!zonas) return error ? <Aviso>{error}</Aviso> : <Cargando />

  const mesas = zonas.flatMap((z) => z.mesas)
  const libres = mesas.filter((m) => m.estado === 'libre').length

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">Mesas</h1>
          <p className="text-sm text-stone-500">
            {libres} de {mesas.length} libres
            {tiempoRealDisponible && <span className="ml-2 text-emerald-600">● En vivo</span>}
          </p>
        </div>

        <div className="ml-auto flex rounded-xl bg-stone-200 p-1">
          {(['plano', 'lista'] as Vista[]).map((v) => (
            <button
              key={v}
              onClick={() => setVista(v)}
              className={`rounded-lg px-4 py-2 text-sm font-medium capitalize ${vista === v ? 'bg-white shadow-sm' : 'text-stone-600'}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-sm">
        {Object.entries(ESTILO_MESA).map(([estado, estilo]) => (
          <span key={estado} className="flex items-center gap-2">
            <span className={`size-3 rounded-full ring-2 ${estilo.fondo}`} /> {estilo.etiqueta}
          </span>
        ))}
      </div>

      {error && <Aviso>{error}</Aviso>}

      {vista === 'plano' ? <Plano zonas={zonas} onElegir={elegir} /> : <Lista zonas={zonas} onElegir={elegir} />}

      <AbrirMesa
        mesa={mesaAbrir}
        onCerrar={() => setMesaAbrir(null)}
        onAbierta={(cuenta) => navegar(`/cuentas/${cuenta.id}`)}
      />
    </div>
  )
}

function AbrirMesa({ mesa, onCerrar, onAbierta }: { mesa: Mesa | null; onCerrar: () => void; onAbierta: (c: Cuenta) => void }) {
  const [comensales, setComensales] = useState(2)
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (mesa) {
      setComensales(Math.min(2, mesa.capacidad))
      setError(null)
    }
  }, [mesa])

  async function abrir() {
    if (!mesa) return
    setEnviando(true)
    try {
      const { data } = await api.post<{ data: Cuenta }>('/cuentas', { mesa_id: mesa.id, comensales })
      onAbierta(data.data)
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal titulo={`Abrir mesa ${mesa?.nombre ?? ''}`} abierto={mesa !== null} onCerrar={onCerrar} ancho="sm">
      <p className="text-center text-sm text-stone-500">¿Cuántas personas?</p>
      <div className="my-4 flex items-center justify-center gap-6">
        <button
          onClick={() => setComensales((c) => Math.max(1, c - 1))}
          className="size-14 rounded-full bg-stone-100 text-2xl font-bold active:bg-stone-200"
          aria-label="Menos"
        >
          −
        </button>
        <span className="w-12 text-center text-4xl font-bold">{comensales}</span>
        <button
          onClick={() => setComensales((c) => Math.min(50, c + 1))}
          className="size-14 rounded-full bg-stone-100 text-2xl font-bold active:bg-stone-200"
          aria-label="Más"
        >
          +
        </button>
      </div>
      {error && <Aviso>{error}</Aviso>}
      <button
        onClick={abrir}
        disabled={enviando}
        className="mt-4 h-14 w-full rounded-xl bg-marca-600 text-lg font-semibold text-white active:bg-marca-700 disabled:opacity-60"
      >
        {enviando ? 'Abriendo…' : 'Abrir mesa'}
      </button>
    </Modal>
  )
}
