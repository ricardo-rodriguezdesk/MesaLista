import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { INICIO_POR_ROL } from '../auth/rutas'
import { API_URL, mensajeDeError } from '../lib/api'

const ERRORES_GOOGLE: Record<string, string> = {
  google: 'No se pudo iniciar sesión con Google. Intenta de nuevo.',
  correo_no_verificado: 'Tu correo de Google no está verificado.',
  no_autorizado: 'Esa cuenta de Google no pertenece a un administrador de MesaLista.',
  sesion: 'Tu sesión terminó. Vuelve a iniciar sesión.',
}

const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫']

export function Login() {
  const { usuario, loginConPin } = useAuth()
  const navegar = useNavigate()
  const [parametros] = useSearchParams()

  const [nombreUsuario, setNombreUsuario] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(ERRORES_GOOGLE[parametros.get('error') ?? ''] ?? null)
  const [enviando, setEnviando] = useState(false)

  if (usuario) return <Navigate to={INICIO_POR_ROL[usuario.rol]} replace />

  function teclear(tecla: string) {
    setError(null)
    if (tecla === '⌫') setPin((p) => p.slice(0, -1))
    else if (tecla && pin.length < 6) setPin((p) => p + tecla)
  }

  async function entrar(evento?: FormEvent) {
    evento?.preventDefault()
    if (!nombreUsuario || pin.length < 4) {
      setError('Escribe tu usuario y tu PIN de 4 a 6 dígitos.')
      return
    }
    setEnviando(true)
    try {
      const u = await loginConPin(nombreUsuario.trim(), pin)
      navegar(INICIO_POR_ROL[u.rol], { replace: true })
    } catch (e) {
      setError(mensajeDeError(e))
      setPin('')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
        <h1 className="text-center text-2xl font-bold text-marca-700">MesaLista</h1>
        <p className="mt-1 text-center text-sm text-stone-500">Inicia sesión para empezar tu turno</p>

        <form onSubmit={entrar} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-stone-700">Usuario</span>
            <input
              value={nombreUsuario}
              onChange={(e) => {
                setNombreUsuario(e.target.value)
                setError(null)
              }}
              autoComplete="username"
              autoCapitalize="none"
              className="mt-1 w-full rounded-xl border border-stone-300 px-4 py-3 text-lg outline-none focus:border-marca-500 focus:ring-2 focus:ring-marca-100"
              placeholder="mesero1"
            />
          </label>

          <div>
            <span className="text-sm font-medium text-stone-700">PIN</span>
            <div className="mt-2 flex justify-center gap-3" aria-label={`PIN de ${pin.length} dígitos`}>
              {Array.from({ length: 6 }, (_, i) => (
                <span
                  key={i}
                  className={`size-4 rounded-full ${i < pin.length ? 'bg-marca-600' : 'bg-stone-200'} ${i >= 4 ? 'opacity-60' : ''}`}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {TECLAS.map((tecla, i) =>
              tecla ? (
                <button
                  key={i}
                  type="button"
                  onClick={() => teclear(tecla)}
                  className="h-14 rounded-xl bg-stone-100 text-xl font-semibold text-stone-800 active:bg-stone-200"
                >
                  {tecla}
                </button>
              ) : (
                <span key={i} />
              ),
            )}
          </div>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={enviando}
            className="h-14 w-full rounded-xl bg-marca-600 text-lg font-semibold text-white active:bg-marca-700 disabled:opacity-60"
          >
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs text-stone-400">
          <span className="h-px flex-1 bg-stone-200" /> Administrador <span className="h-px flex-1 bg-stone-200" />
        </div>

        <a
          href={`${API_URL}/auth/google/redirect`}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-stone-300 font-medium text-stone-700 hover:bg-stone-50"
        >
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
            <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2-1.9 3.3-4.7 3.3-8z" />
            <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z" />
            <path fill="#FBBC05" d="M5.8 14c-.2-.7-.4-1.3-.4-2s.1-1.4.4-2V7.2H2.1a11 11 0 0 0 0 9.6L5.8 14z" />
            <path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.2 1.6l3.1-3.1A11 11 0 0 0 2.1 7.2L5.8 10c.9-2.6 3.3-4.6 6.2-4.6z" />
          </svg>
          Entrar con Google
        </a>
      </div>
    </div>
  )
}
