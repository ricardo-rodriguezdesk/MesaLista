import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, token } from '../lib/api'
import type { Usuario } from '../lib/tipos'

interface AuthValor {
  usuario: Usuario | null
  cargando: boolean
  loginConPin: (usuario: string, pin: string) => Promise<Usuario>
  loginConToken: (valor: string) => Promise<Usuario>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthValor | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [cargando, setCargando] = useState(() => token.obtener() !== null)

  const cargarUsuario = useCallback(async (): Promise<Usuario> => {
    const { data } = await api.get<{ data: Usuario }>('/auth/me')
    setUsuario(data.data)
    return data.data
  }, [])

  // Al abrir la app, si hay un token guardado se recupera la sesión
  useEffect(() => {
    if (!token.obtener()) return
    cargarUsuario()
      .catch(() => token.borrar())
      .finally(() => setCargando(false))
  }, [cargarUsuario])

  const loginConPin = useCallback(async (nombreUsuario: string, pin: string) => {
    const { data } = await api.post<{ token: string; usuario: Usuario }>('/auth/login', {
      usuario: nombreUsuario,
      pin,
    })
    token.guardar(data.token)
    setUsuario(data.usuario)
    return data.usuario
  }, [])

  // Google OAuth: el backend regresa con el token en la URL
  const loginConToken = useCallback(
    async (valor: string) => {
      token.guardar(valor)
      try {
        return await cargarUsuario()
      } catch (error) {
        token.borrar()
        throw error
      }
    },
    [cargarUsuario],
  )

  // Cierra la sesión en el dispositivo de inmediato y avisa al servidor en segundo plano,
  // así el botón "Salir" responde al instante aunque la API tarde o no esté disponible.
  const logout = useCallback(async () => {
    const actual = token.obtener()
    token.borrar()
    setUsuario(null)
    if (!actual) return
    api
      .post('/auth/logout', null, { headers: { Authorization: `Bearer ${actual}` } })
      .catch(() => {
        // El token se revoca solo al expirar si el servidor no respondió
      })
  }, [])

  const valor = useMemo(
    () => ({ usuario, cargando, loginConPin, loginConToken, logout }),
    [usuario, cargando, loginConPin, loginConToken, logout],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthValor {
  const valor = useContext(AuthContext)
  if (!valor) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return valor
}
