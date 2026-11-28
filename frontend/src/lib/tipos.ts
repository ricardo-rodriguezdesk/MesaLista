export type Rol = 'administrador' | 'cajero' | 'mesero' | 'cocina'

export interface Usuario {
  id: number
  nombre: string
  usuario: string | null
  email: string | null
  rol: Rol
  activo: boolean
}

export const NOMBRE_ROL: Record<Rol, string> = {
  administrador: 'Administrador',
  cajero: 'Caja',
  mesero: 'Mesero',
  cocina: 'Cocina',
}
