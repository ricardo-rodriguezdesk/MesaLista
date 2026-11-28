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

export interface PedidoCocina {
  id: number
  cuenta_id: number
  mesa: string | null
  mesero: string | null
  producto: string | null
  cantidad: number
  notas: string | null
  comensal: number | null
  estado: EstadoPlatillo
  enviado_en: string | null
  minutos_espera: number
}

export interface CuentaEnCurso {
  id: number
  mesa: { id: number; nombre: string }
  mesero: string
  comensales: number
  estado: EstadoCuenta
  total: number
  abierta_en: string | null
}

export interface GrupoDivision {
  comensal: number | null
  platillos: { id: number; producto: string; cantidad: number; importe: number }[]
  subtotal: number
  iva: number
  total: number
}

export interface Division {
  cuenta_id: number
  total_por_cobrar: number
  comensales: GrupoDivision[]
}

export type MetodoPago = 'efectivo' | 'tarjeta' | 'transferencia'

export interface Ticket {
  id: number
  folio: string
  fecha: string | null
  cuenta_id: number
  mesa: string | null
  mesero: string | null
  platillos: { producto: string | null; cantidad: number; precio_unitario: number; importe: number }[]
  subtotal: number
  iva: number
  total: number
  propina: number
  total_pagado: number
  pagos: { metodo: MetodoPago; monto: number; recibido: number | null; cambio: number }[]
  cambio: number
  facturado: boolean
}
