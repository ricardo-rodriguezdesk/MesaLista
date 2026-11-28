import type { EstadoMesa } from '../../lib/tipos'

export const ESTILO_MESA: Record<EstadoMesa, { fondo: string; etiqueta: string }> = {
  libre: { fondo: 'bg-emerald-500 text-white ring-emerald-600', etiqueta: 'Libre' },
  ocupada: { fondo: 'bg-amber-400 text-amber-950 ring-amber-500', etiqueta: 'Ocupada' },
  cuenta_pedida: { fondo: 'bg-rose-500 text-white ring-rose-600', etiqueta: 'Cuenta pedida' },
}

export const ESTILO_ZONA: Record<string, string> = {
  salon: 'bg-white',
  terraza: 'bg-lime-50',
  barra: 'bg-stone-200/70',
}
