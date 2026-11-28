import { useEffect, useRef } from 'react'
import { escucharTiempoReal, tiempoRealDisponible, type EventoTiempoReal } from '../lib/tiempoReal'

/**
 * Ejecuta `recargar` cuando llega alguno de los eventos indicados.
 * Si Supabase no está configurado, recarga cada 15 segundos como respaldo.
 */
export function useTiempoReal(eventos: EventoTiempoReal[], recargar: () => void) {
  const recargarRef = useRef(recargar)
  const clave = eventos.join(',')

  useEffect(() => {
    recargarRef.current = recargar
  })

  useEffect(() => {
    const interesantes = new Set(clave.split(','))
    let pendiente: ReturnType<typeof setTimeout> | undefined

    // Agrupa avisos seguidos (por ejemplo, una comanda con varios platillos) en una sola recarga
    const programar = () => {
      clearTimeout(pendiente)
      pendiente = setTimeout(() => recargarRef.current(), 250)
    }

    const dejarDeEscuchar = escucharTiempoReal((evento) => {
      if (interesantes.has(evento)) programar()
    })

    const respaldo = tiempoRealDisponible ? undefined : setInterval(() => recargarRef.current(), 15000)

    // Al volver a la pestaña o reconectarse a internet, se actualiza
    const alVolver = () => {
      if (document.visibilityState === 'visible') recargarRef.current()
    }
    document.addEventListener('visibilitychange', alVolver)
    window.addEventListener('online', alVolver)

    return () => {
      dejarDeEscuchar()
      clearTimeout(pendiente)
      clearInterval(respaldo)
      document.removeEventListener('visibilitychange', alVolver)
      window.removeEventListener('online', alVolver)
    }
  }, [clave])
}
