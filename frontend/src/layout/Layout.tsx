import { NavLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { NOMBRE_ROL, type Rol } from '../lib/tipos'

interface Enlace {
  a: string
  texto: string
  roles: Rol[]
}

/** Menú de navegación: cada rol ve solo sus pantallas (el administrador ve todas). */
const ENLACES: Enlace[] = [
  { a: '/mesas', texto: 'Mesas', roles: ['mesero', 'cajero'] },
  { a: '/cocina', texto: 'Cocina', roles: ['cocina'] },
  { a: '/caja', texto: 'Caja', roles: ['cajero'] },
  { a: '/admin', texto: 'Administración', roles: [] },
]

export function Layout() {
  const { usuario, logout } = useAuth()
  const navegar = useNavigate()

  if (!usuario) return null

  const visibles = ENLACES.filter((e) => usuario.rol === 'administrador' || e.roles.includes(usuario.rol))

  async function salir() {
    await logout()
    navegar('/login', { replace: true })
  }

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-2">
          <span className="text-lg font-bold tracking-tight text-marca-700">MesaLista</span>

          <nav className="flex flex-1 gap-1 overflow-x-auto">
            {visibles.map((e) => (
              <NavLink
                key={e.a}
                to={e.a}
                className={({ isActive }) =>
                  `rounded-lg px-4 py-2.5 text-sm font-medium whitespace-nowrap transition ${
                    isActive ? 'bg-marca-600 text-white' : 'text-stone-600 hover:bg-stone-100'
                  }`
                }
              >
                {e.texto}
              </NavLink>
            ))}
          </nav>

          <div className="hidden text-right text-sm leading-tight sm:block">
            <div className="font-medium">{usuario.nombre}</div>
            <div className="text-stone-500">{NOMBRE_ROL[usuario.rol]}</div>
          </div>
          <button
            onClick={salir}
            className="rounded-lg border border-stone-300 px-3 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-100"
          >
            Salir
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 p-4">
        <Outlet />
      </main>
    </div>
  )
}
