import { createClient, type RealtimeChannel } from '@supabase/supabase-js'

/**
 * Avisos en tiempo real (Supabase Realtime Broadcast).
 * Laravel publica avisos cortos ("la mesa 3 cambió") y cada pantalla vuelve
 * a pedir sus datos a la API. Se abre un solo canal para toda la aplicación.
 */
export type EventoTiempoReal = 'mesa.actualizada' | 'croquis.actualizado' | 'pedido.nuevo' | 'pedido.actualizado'

type Oyente = (evento: EventoTiempoReal, datos: Record<string, unknown>) => void

const URL = import.meta.env.VITE_SUPABASE_URL
const LLAVE = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
const CANAL = import.meta.env.VITE_SUPABASE_REALTIME_CANAL ?? 'mesalista'

export const tiempoRealDisponible = Boolean(URL && LLAVE)

const oyentes = new Set<Oyente>()
let canal: RealtimeChannel | null = null

function conectar() {
  if (canal || !URL || !LLAVE) return

  const cliente = createClient(URL, LLAVE, { auth: { persistSession: false } })
  canal = cliente
    .channel(CANAL)
    .on('broadcast', { event: '*' }, (mensaje) => {
      const evento = mensaje.event as EventoTiempoReal
      const datos = (mensaje.payload ?? {}) as Record<string, unknown>
      oyentes.forEach((oyente) => oyente(evento, datos))
    })
    .subscribe()
}

/** Escucha los avisos. Devuelve la función para dejar de escuchar. */
export function escucharTiempoReal(oyente: Oyente): () => void {
  conectar()
  oyentes.add(oyente)
  return () => {
    oyentes.delete(oyente)
  }
}
