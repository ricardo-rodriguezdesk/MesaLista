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

/** Tiempo transcurrido legible: "8 min", "1 h 25 min", "3 días". */
export function tiempoDesde(fecha: string | null): string {
  const minutos = minutosDesde(fecha)
  if (minutos < 60) return `${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) {
    const resto = minutos % 60
    return resto ? `${horas} h ${resto} min` : `${horas} h`
  }
  const dias = Math.floor(horas / 24)
  return dias === 1 ? '1 día' : `${dias} días`
}
