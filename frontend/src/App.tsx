import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { RutaProtegida } from './auth/RutaProtegida'
import { INICIO_POR_ROL } from './auth/rutas'
import { Layout } from './layout/Layout'
import { AuthCallback } from './pages/AuthCallback'
import { Login } from './pages/Login'
import { Pendiente } from './pages/Pendiente'

function Inicio() {
  const { usuario } = useAuth()
  return <Navigate to={usuario ? INICIO_POR_ROL[usuario.rol] : '/login'} replace />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/auth/callback" element={<AuthCallback />} />

          <Route element={<RutaProtegida />}>
            <Route element={<Layout />}>
              <Route index element={<Inicio />} />

              <Route element={<RutaProtegida roles={['mesero', 'cajero']} />}>
                <Route path="/mesas" element={<Pendiente titulo="Mesas" />} />
              </Route>
              <Route element={<RutaProtegida roles={['cocina']} />}>
                <Route path="/cocina" element={<Pendiente titulo="Cocina" />} />
              </Route>
              <Route element={<RutaProtegida roles={['cajero']} />}>
                <Route path="/caja" element={<Pendiente titulo="Caja" />} />
              </Route>
              <Route element={<RutaProtegida roles={[]} />}>
                <Route path="/admin" element={<Pendiente titulo="Administración" />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Inicio />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
