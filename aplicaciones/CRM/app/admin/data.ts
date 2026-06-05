export type Tipo      = 'visita' | 'proveedor' | 'delivery'
export type UserRole  = 'guardia' | 'superadmin'

export interface Autorizacion {
  id: string
  nombre_visitante: string
  tipo: Tipo
  unidad: string
  vecino_nombre: string
  hora_desde: string
  hora_hasta: string
}

export interface UsuarioData {
  role: UserRole
  barrio?: string
  token?: string
  autorizaciones?: Autorizacion[]
}

export interface BarrioCliente {
  id: string
  nombre: string
  plan: 'Starter' | 'Pro'
  residentes: number
  autorizacionesHoy: number
  estado: 'activo' | 'onboarding' | 'inactivo'
  clienteDesde: string
}

export const PASSWORD = '1234'

// Mapa token → usuario (para barrios/guardias)
export const TOKEN_MAP: Record<string, string> = {
  '1234':  'admin1',
  '12345': 'admin2',
}

export const BARRIOS_CLIENTES: BarrioCliente[] = [
  { id: '1', nombre: 'Country El Paraíso',  plan: 'Pro',     residentes: 89, autorizacionesHoy: 14, estado: 'activo',     clienteDesde: 'Noviembre 2024' },
  { id: '2', nombre: 'Barrio Las Palmas',   plan: 'Pro',     residentes: 47, autorizacionesHoy: 8,  estado: 'activo',     clienteDesde: 'Marzo 2025'     },
  { id: '3', nombre: 'Barrio San Marcos',   plan: 'Starter', residentes: 31, autorizacionesHoy: 5,  estado: 'activo',     clienteDesde: 'Enero 2025'     },
  { id: '4', nombre: 'Barrio Los Pinos',    plan: 'Starter', residentes: 23, autorizacionesHoy: 2,  estado: 'activo',     clienteDesde: 'Abril 2025'     },
  { id: '5', nombre: 'Barrio Santa Rosa',   plan: 'Starter', residentes: 0,  autorizacionesHoy: 0,  estado: 'onboarding', clienteDesde: 'Mayo 2025'      },
]

export const USUARIOS: Record<string, UsuarioData> = {
  superadmin: {
    role: 'superadmin',
  },

  admin1: {
    role: 'guardia',
    barrio: 'Barrio Las Palmas',
    token: '1234',
    autorizaciones: [
      { id: '1',  nombre_visitante: 'Pinturería Don Ramón',  tipo: 'proveedor', unidad: 'Casa 11',  vecino_nombre: 'Claudia Vargas',   hora_desde: '08:00', hora_hasta: '11:00' },
      { id: '2',  nombre_visitante: 'Lucía Fernández',       tipo: 'visita',    unidad: 'Casa 14',  vecino_nombre: 'Marcos Pérez',     hora_desde: '09:00', hora_hasta: '12:00' },
      { id: '3',  nombre_visitante: 'Martínez Plomería',     tipo: 'proveedor', unidad: 'Casa 8',   vecino_nombre: 'Ana Rodríguez',    hora_desde: '10:00', hora_hasta: '13:00' },
      { id: '4',  nombre_visitante: 'Facundo López',         tipo: 'visita',    unidad: 'Depto 3B', vecino_nombre: 'Santiago Gómez',   hora_desde: '11:30', hora_hasta: '14:00' },
      { id: '5',  nombre_visitante: 'Mercado Libre',         tipo: 'delivery',  unidad: 'Casa 22',  vecino_nombre: 'Laura Benítez',    hora_desde: '14:00', hora_hasta: '16:00' },
      { id: '6',  nombre_visitante: 'Electricidad Total',    tipo: 'proveedor', unidad: 'Depto 4A', vecino_nombre: 'María Torres',     hora_desde: '13:00', hora_hasta: '16:30' },
      { id: '7',  nombre_visitante: 'Carlos Fernández',      tipo: 'visita',    unidad: 'Casa 7',   vecino_nombre: 'Diego Suárez',     hora_desde: '15:00', hora_hasta: '18:00' },
      { id: '8',  nombre_visitante: 'Amazon',                tipo: 'delivery',  unidad: 'Casa 3',   vecino_nombre: 'Roberto Díaz',     hora_desde: '16:00', hora_hasta: '18:00' },
      { id: '9',  nombre_visitante: 'Familia Rodríguez',     tipo: 'visita',    unidad: 'Casa 19',  vecino_nombre: 'Patricia Morales', hora_desde: '19:00', hora_hasta: '23:00' },
      { id: '10', nombre_visitante: 'OLX Delivery',          tipo: 'delivery',  unidad: 'Depto 2A', vecino_nombre: 'Gustavo Herrera',  hora_desde: '18:00', hora_hasta: '20:00' },
      { id: '11', nombre_visitante: 'Bruno Sánchez',         tipo: 'visita',    unidad: 'Casa 5',   vecino_nombre: 'Valeria Castro',   hora_desde: '20:00', hora_hasta: '23:30' },
    ],
  },

  admin2: {
    role: 'guardia',
    barrio: 'Barrio San Marcos',
    token: '12345',
    autorizaciones: [
      { id: '1',  nombre_visitante: 'Jardinería Verde',      tipo: 'proveedor', unidad: 'Lote 2',   vecino_nombre: 'Fernando Ríos',    hora_desde: '07:30', hora_hasta: '10:30' },
      { id: '2',  nombre_visitante: 'Sofía Medina',          tipo: 'visita',    unidad: 'Lote 17',  vecino_nombre: 'Jimena Acosta',    hora_desde: '09:00', hora_hasta: '11:30' },
      { id: '3',  nombre_visitante: 'TechRepair SRL',        tipo: 'proveedor', unidad: 'Lote 9',   vecino_nombre: 'Hernán Blanco',    hora_desde: '10:30', hora_hasta: '13:00' },
      { id: '4',  nombre_visitante: 'Rappi',                 tipo: 'delivery',  unidad: 'Lote 4',   vecino_nombre: 'Cecilia Romero',   hora_desde: '12:00', hora_hasta: '13:30' },
      { id: '5',  nombre_visitante: 'Agustín Paredes',       tipo: 'visita',    unidad: 'Lote 21',  vecino_nombre: 'Nicolás Vega',     hora_desde: '13:00', hora_hasta: '15:00' },
      { id: '6',  nombre_visitante: 'Claro Técnico',         tipo: 'proveedor', unidad: 'Lote 6',   vecino_nombre: 'Silvia Ponce',     hora_desde: '14:30', hora_hasta: '17:00' },
      { id: '7',  nombre_visitante: 'Pedidos Ya',            tipo: 'delivery',  unidad: 'Lote 13',  vecino_nombre: 'Andrés Cabrera',   hora_desde: '15:00', hora_hasta: '16:30' },
      { id: '8',  nombre_visitante: 'Natalia Sosa',          tipo: 'visita',    unidad: 'Lote 3',   vecino_nombre: 'Lorena Figueroa',  hora_desde: '16:00', hora_hasta: '19:00' },
      { id: '9',  nombre_visitante: 'Fletes Rápidos SA',     tipo: 'proveedor', unidad: 'Lote 8',   vecino_nombre: 'Martín Salinas',   hora_desde: '17:30', hora_hasta: '19:30' },
      { id: '10', nombre_visitante: 'Familia Ibáñez',        tipo: 'visita',    unidad: 'Lote 25',  vecino_nombre: 'Carolina Méndez',  hora_desde: '19:30', hora_hasta: '22:30' },
      { id: '11', nombre_visitante: 'DHL Express',           tipo: 'delivery',  unidad: 'Lote 11',  vecino_nombre: 'Pablo Arroyo',     hora_desde: '20:00', hora_hasta: '21:00' },
    ],
  },
}
