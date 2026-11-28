import type { Rol } from '../lib/tipos'

/** Pantalla con la que empieza cada rol al iniciar sesión. */
export const INICIO_POR_ROL: Record<Rol, string> = {
  administrador: '/mesas',
  mesero: '/mesas',
  cajero: '/caja',
  cocina: '/cocina',
}
