import type { EstadoPlatillo } from '../../lib/tipos'

export const ESTILO_PLATILLO: Record<EstadoPlatillo, { clase: string; texto: string }> = {
  pendiente: { clase: 'bg-stone-200 text-stone-700', texto: 'En cola' },
  preparando: { clase: 'bg-amber-100 text-amber-800', texto: 'Preparando' },
  listo: { clase: 'bg-emerald-100 text-emerald-800', texto: 'Listo' },
  entregado: { clase: 'bg-sky-100 text-sky-800', texto: 'Entregado' },
  cancelado: { clase: 'bg-red-100 text-red-700 line-through', texto: 'Cancelado' },
}
