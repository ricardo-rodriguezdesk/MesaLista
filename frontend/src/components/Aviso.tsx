import type { ReactNode } from 'react'

export function Aviso({ tipo = 'error', children }: { tipo?: 'error' | 'exito' | 'info'; children: ReactNode }) {
  const estilos = {
    error: 'bg-red-50 text-red-700 ring-red-200',
    exito: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    info: 'bg-sky-50 text-sky-700 ring-sky-200',
  }
  return <div className={`rounded-xl px-4 py-3 text-sm ring-1 ${estilos[tipo]}`}>{children}</div>
}
