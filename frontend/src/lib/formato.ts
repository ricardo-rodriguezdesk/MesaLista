const moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })

export const dinero = (valor: number): string => moneda.format(valor)

export function minutosDesde(fecha: string | null): number {
  if (!fecha) return 0
  return Math.max(0, Math.floor((Date.now() - new Date(fecha).getTime()) / 60000))
}

export function hora(fecha: string | null): string {
  if (!fecha) return ''
  return new Date(fecha).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
}
