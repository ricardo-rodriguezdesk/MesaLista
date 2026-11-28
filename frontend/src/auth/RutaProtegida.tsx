import { Navigate, Outlet, useLocation } from 'react-router'
import type { Rol } from '../lib/tipos'
import { useAuth } from './AuthContext'
import { INICIO_POR_ROL } from './rutas'
import { Cargando } from '../layout/Cargando'

/**
 * Solo deja pasar a usuarios con sesión y, si se indican, con alguno de los roles.
 * El administrador puede entrar a todas las pantallas (igual que en la API).
 */
export function RutaProtegida({ roles }: { roles?: Rol[] }) {
  const { usuario, cargando } = useAuth()
  const ubicacion = useLocation()

  if (cargando) return <Cargando />

  if (!usuario) {
    return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />
  }

  if (roles && usuario.rol !== 'administrador' && !roles.includes(usuario.rol)) {
    return <Navigate to={INICIO_POR_ROL[usuario.rol]} replace />
  }

  return <Outlet />
}
