import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { INICIO_POR_ROL } from '../auth/rutas'
import { Cargando } from '../layout/Cargando'

/**
 * Google regresa aquí con el token en el fragmento de la URL (#token=...).
 * El fragmento nunca se envía a ningún servidor, así que el token no queda en logs.
 */
export function AuthCallback() {
  const { loginConToken } = useAuth()
  const navegar = useNavigate()
  const procesado = useRef(false)

  useEffect(() => {
    if (procesado.current) return
    procesado.current = true

    const valor = new URLSearchParams(window.location.hash.slice(1)).get('token')
    window.history.replaceState(null, '', window.location.pathname)

    if (!valor) {
      navegar('/login?error=google', { replace: true })
      return
    }

    loginConToken(valor)
      .then((u) => navegar(INICIO_POR_ROL[u.rol], { replace: true }))
      .catch(() => navegar('/login?error=google', { replace: true }))
  }, [loginConToken, navegar])

  return <Cargando texto="Iniciando sesión…" />
}
