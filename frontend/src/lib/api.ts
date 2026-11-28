import axios, { AxiosError } from 'axios'

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api'

const LLAVE_TOKEN = 'mesalista_token'

export const token = {
  obtener: (): string | null => localStorage.getItem(LLAVE_TOKEN),
  guardar: (valor: string) => localStorage.setItem(LLAVE_TOKEN, valor),
  borrar: () => localStorage.removeItem(LLAVE_TOKEN),
}

/**
 * Cliente de la API de Laravel. Agrega el token de Sanctum a cada petición
 * y, si la sesión expiró o fue revocada (401), regresa al inicio de sesión.
 */
export const api = axios.create({
  baseURL: API_URL,
  headers: { Accept: 'application/json' },
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const valor = token.obtener()
  if (valor) {
    config.headers.Authorization = `Bearer ${valor}`
  }
  return config
})

api.interceptors.response.use(
  (respuesta) => respuesta,
  (error: AxiosError) => {
    const esLogin = error.config?.url?.includes('/auth/login')
    if (error.response?.status === 401 && !esLogin && token.obtener()) {
      token.borrar()
      window.location.assign('/login?error=sesion')
    }
    return Promise.reject(error)
  },
)

interface RespuestaError {
  message?: string
  errors?: Record<string, string[]>
}

/**
 * Convierte cualquier error de la API en un mensaje legible en español.
 */
export function mensajeDeError(error: unknown): string {
  if (axios.isAxiosError<RespuestaError>(error)) {
    if (!error.response) {
      return 'No hay conexión con el servidor. Revisa tu internet.'
    }
    const datos = error.response.data
    const primero = datos?.errors ? Object.values(datos.errors)[0]?.[0] : undefined
    if (primero) return primero
    if (error.response.status === 429) return 'Demasiados intentos. Espera un minuto.'
    if (datos?.message) return datos.message
  }
  return 'Ocurrió un error inesperado.'
}
