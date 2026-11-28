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

export type EstadoMesa = 'libre' | 'ocupada' | 'cuenta_pedida'
export type EstadoCuenta = 'abierta' | 'cuenta_pedida' | 'cerrada' | 'cancelada'
export type EstadoPlatillo = 'pendiente' | 'preparando' | 'listo' | 'entregado' | 'cancelado'

export interface ResumenCuenta {
  id: number
  comensales: number
  mesero: string | null
  total: number
  abierta_en: string | null
}

export interface Mesa {
  id: number
  zona_id: number
  nombre: string
  capacidad: number
  forma: 'cuadrada' | 'redonda' | 'barra'
  x: number
  y: number
  ancho: number
  alto: number
  rotacion: number
  estado: EstadoMesa
  activo: boolean
  cuenta?: ResumenCuenta | null
}

export interface Zona {
  id: number
  nombre: string
  tipo: 'salon' | 'terraza' | 'barra'
  x: number
  y: number
  ancho: number
  alto: number
  mesas: Mesa[]
}

export interface Producto {
  id: number
  categoria_id: number
  nombre: string
  descripcion: string | null
  precio: number
  precio_sin_iva: number
  iva: number
  activo: boolean
}

export interface Categoria {
  id: number
  nombre: string
  orden: number
  productos: Producto[]
}

export interface Platillo {
  id: number
  ticket_id: number | null
  producto_id: number
  producto: string
  cantidad: number
  precio_unitario: number
  importe: number
  notas: string | null
  comensal: number | null
  estado: EstadoPlatillo
  enviado_en: string | null
  listo_en: string | null
}

export interface Cuenta {
  id: number
  mesa: { id: number; nombre: string }
  mesero: string
  comensales: number
  estado: EstadoCuenta
  subtotal: number
  iva: number
  total: number
  abierta_en: string | null
  cerrada_en: string | null
  platillos: Platillo[]
}
