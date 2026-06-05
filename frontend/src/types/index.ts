export type RolUsuario = "admin" | "tecnico";

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  rol: RolUsuario;
  telefono: string | null;
  condominios_asignados: number[];
  notificaciones_activadas: boolean;
  is_active: boolean;
}

export interface Condominio {
  id: number;
  nombre: string;
  rut: string;
  direccion: string;
  comuna: string;
  ciudad: string;
  contacto_nombre: string | null;
  contacto_telefono: string | null;
  contacto_email: string | null;
  notas: string | null;
  activo: boolean;
  ubicaciones_count?: number;
  created_at: string;
}

export interface Ubicacion {
  id: number;
  condominio: number;
  condominio_nombre: string;
  nombre: string;
  piso: string | null;
  area: string | null;
  nivel_riesgo: "bajo" | "medio";
  instrucciones_acceso: string | null;
  tiene_camaras: boolean;
  notas: string | null;
  activo: boolean;
}

export type TipoMaquina =
  | "vending_snacks"
  | "vending_bebidas"
  | "coffee"
  | "combo"
  | "especial";

export type EstadoMaquina =
  | "activa"
  | "en_mantenimiento"
  | "fuera_de_servicio"
  | "pendiente_instalacion";

export interface Maquina {
  id: number;
  tipo: TipoMaquina;
  tipo_display: string;
  modelo: string;
  numero_serie: string;
  ubicacion: Ubicacion | null;
  estado: EstadoMaquina;
  estado_display: string;
  fecha_instalacion: string | null;
  capacidad_total: number;
  stock_actual: number;
  stock_percent: number;
  iot_habilitado: boolean;
  iot_ultimo_ping: string | null;
  activo: boolean;
  condominio?: string;
}

export interface Producto {
  id: number;
  nombre: string;
  descripcion: string | null;
  categoria: string;
  categoria_display: string;
  precio_venta: string;
  costo: string | null;
  codigo_barras: string | null;
  sku: string;
  imagen: string | null;
  activo: boolean;
}

export interface SlotMaquina {
  id: number;
  maquina: number;
  producto: number | null;
  producto_nombre: string | null;
  numero_slot: number;
  capacidad: number;
  cantidad_actual: number;
  porcentaje: number;
  posicion_fila: number | null;
  posicion_columna: number | null;
}

export type TipoMantenimiento = "preventivo" | "correctivo" | "emergencia";
export type EstadoMantenimiento =
  | "programado"
  | "en_progreso"
  | "completado"
  | "cancelado";
export type PrioridadMantenimiento = "baja" | "media" | "alta";
export type ResultadoMantenimiento = "exitoso" | "parcial" | "fallido";

export interface PiezaMantenimiento {
  id: number;
  mantenimiento: number;
  nombre: string;
  cantidad: number;
  costo_unitario: string;
  costo_total: string;
  proveedor: string | null;
  notas: string | null;
}

export interface ImagenMantenimiento {
  id: number;
  mantenimiento: number;
  imagen: string;
  descripcion: string | null;
  subida_en: string;
}

export interface NotaMantenimiento {
  id: number;
  mantenimiento: number;
  usuario: number | null;
  usuario_nombre: string;
  contenido: string;
  tipo: string;
  creada_en: string;
}

export interface Mantenimiento {
  id: number;
  maquina: number;
  maquina_info: string;
  maquina_tipo?: string;
  condominio?: string;
  tipo: TipoMantenimiento;
  tipo_display: string;
  prioridad: PrioridadMantenimiento;
  prioridad_display: string;
  estado: EstadoMantenimiento;
  estado_display: string;
  titulo: string;
  descripcion: string;
  notas_resolucion: string | null;
  costo_total?: string;
  costo_repuestos?: string;
  costo_mano_obra?: string;
  fecha_programada: string;
  fecha_inicio: string | null;
  fecha_completado: string | null;
  duracion_estimada: number | null;
  asignado_a: number | null;
  asignado_a_nombre: string | null;
  completado_por: number | null;
  completado_por_nombre?: string;
  resultado: ResultadoMantenimiento | null;
  piezas?: PiezaMantenimiento[];
  imagenes?: ImagenMantenimiento[];
  notas?: NotaMantenimiento[];
}

export type FrecuenciaPrograma =
  | "diario" | "semanal" | "quincenal" | "mensual"
  | "bimestral" | "trimestral" | "semestral" | "anual";

export interface MantenimientoProgramado {
  id: number;
  maquina: number;
  maquina_info: string;
  tipo: TipoMantenimiento;
  tipo_display: string;
  titulo: string;
  descripcion: string;
  frecuencia: FrecuenciaPrograma;
  frecuencia_display: string;
  dia_preferido: number | null;
  asignado_a: number | null;
  duracion_estimada: number | null;
  activo: boolean;
}

export interface CalendarEvent {
  id: number;
  titulo: string;
  maquina: string;
  tipo: string;
  estado: string;
  prioridad: string;
  fecha_programada: string;
  asignado_a: string | null;
  start: string;
  end: string;
  color: string;
}

export interface MantenimientoResumen {
  pendientes: number;
  en_progreso: number;
  completados_mes: number;
  atrasados: number;
  proximos_7_dias: number;
}

export type SeveridadAlerta = "info" | "warning" | "critical";
export interface Alerta {
  id: number;
  maquina: number;
  maquina_info: string;
  tipo: string;
  tipo_display: string;
  severidad: SeveridadAlerta;
  severidad_display: string;
  titulo: string;
  descripcion: string;
  leida: boolean;
  resuelta: boolean;
  created_at: string;
}

export interface DashboardResumen {
  total_maquinas: number;
  maquinas_activas: number;
  maquinas_en_mantenimiento: number;
  maquinas_fuera_de_servicio: number;
  maquinas_con_iot: number;
  alertas_activas: number;
  alertas_criticas: number;
  mantenimientos_pendientes: number;
  stock_promedio: number;
  maquinas_stock_bajo: number;
}

export interface VentaDiaria {
  fecha: string;
  ventas: number;
  ingresos: number;
}

export interface TopProducto {
  id: number;
  nombre: string;
  categoria: string;
  unidades_vendidas: number;
  ingresos: number;
}

export interface StockCategoria {
  categoria: string;
  stock_actual: number;
  capacidad_total: number;
  porcentaje: number;
}

export interface DistribucionAlertas {
  tipo: string;
  cantidad: number;
  severidad: string;
}

export interface MetricasMantenimiento {
  total_completados: number;
  costo_total: number;
  duracion_promedio: number;
  por_tipo: { tipo: string; cantidad: number; costo_total: number | null }[];
}

export interface TendenciaInventario {
  fecha: string;
  valor: number;
}

export interface ActividadReciente {
  id: number;
  tipo: string;
  titulo: string;
  maquina: string;
  fecha: string;
  severidad: string | null;
}
