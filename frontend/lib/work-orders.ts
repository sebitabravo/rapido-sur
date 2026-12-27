export interface WorkOrder {
  id: number
  vehiculo: {
    id: number
    patente: string
    marca: string
    modelo: string
  }
  tipo: string
  estado: string
  prioridad: string
  fechaCreacion: string
  fechaInicio?: string
  fechaCierre?: string
  fechaFinalizacion?: string
  descripcion: string
  observaciones?: string
  costoEstimado?: number
  costoReal?: number
  mecanico?: {
    id: number
    nombre: string
    email?: string
  }
}

type OrderResponse = Omit<WorkOrder, "fechaCreacion" | "mecanico"> & {
  fechaCreacion?: string
  fecha_creacion?: string
  fecha_inicio?: string
  fecha_cierre?: string
  costo_estimado?: number
  costo_real?: number
  mecanico?: { id: number; nombre?: string; nombre_completo?: string; email?: string } | null
}

export function normalizeOrder(order: OrderResponse): WorkOrder {
  return {
    ...order,
    fechaCreacion: order.fecha_creacion ?? order.fechaCreacion ?? "",
    fechaInicio: order.fecha_inicio ?? order.fechaInicio,
    fechaCierre: order.fecha_cierre ?? order.fechaCierre,
    fechaFinalizacion: order.fecha_cierre ?? order.fechaFinalizacion,
    costoEstimado: order.costo_estimado ?? order.costoEstimado,
    costoReal: order.costo_real ?? order.costoReal,
    mecanico: order.mecanico ? {
      id: order.mecanico.id,
      nombre: order.mecanico.nombre_completo ?? order.mecanico.nombre ?? "",
      email: order.mecanico.email,
    } : undefined,
  }
}
