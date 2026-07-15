// Modelos e interfaces compartidas del frontend SIGEP.

export type RolPersonal =
  | 'DIRECTOR'
  | 'JEFE_SEGURIDAD'
  | 'SUPERVISOR'
  | 'GUARDIA'
  | 'ADMINISTRATIVO'
  | 'TECNOLOGIA';

export type EstadoPreso = 'ACTIVO' | 'INACTIVO';
export type Turno = 'MANANA' | 'TARDE' | 'NOCHE';
export type TipoAlerta = 'AUSENCIA' | 'FUGA' | 'SISTEMA';
export type NivelAlerta = 'INFO' | 'ADVERTENCIA' | 'CRITICA';

export interface Usuario {
  id: string;
  usuario: string;
  nombre: string;
  apellido: string;
  cargo: RolPersonal;
}

export interface LoginResponse {
  access_token: string;
  usuario: Usuario;
}

export interface Pabellon {
  id: string;
  nombre: string;
  celdas?: Celda[];
}

export interface Celda {
  id: string;
  codigo: string;
  pabellonId: string;
  pabellon?: Pabellon;
  _count?: { presos: number };
}

export interface Interno {
  id: string;
  codigoUnico: string;
  nombre: string;
  apellido: string;
  estado: EstadoPreso;
  huellaToken?: string | null;
  huellaImagen?: string | null; // imagen de la huella (solo en el expediente)
  foto?: string | null;
  celdaId: string;
  celda?: Celda;
  createdAt?: string;
}

export interface AsistenciaItem {
  id: string;
  fechaHora: string;
  estado: string;
  tipoMovimiento?: string | null;
  lectorId?: string | null;
}

// Expediente completo devuelto por GET /internos/:id
export interface ExpedienteInterno extends Interno {
  asistencias: AsistenciaItem[];
  alertas: Alerta[];
}

export interface Asignacion {
  id: string;
  pabellonId: string;
  turno: Turno;
  pabellon?: Pabellon;
}

export interface PersonalItem {
  id: string;
  codigo: string;
  nombre: string;
  apellido: string;
  cargo: RolPersonal;
  usuario: string;
  estado: string;
  asignaciones?: Asignacion[];
}

export interface Horario {
  id: string;
  nombre: string;
  horaInicio: string;
  horaFin: string;
  activo: boolean;
}

export interface Alerta {
  id: string;
  tipo: TipoAlerta;
  nivel: NivelAlerta;
  mensaje: string;
  leida: boolean;
  fechaHora: string;
  preso?: Interno | null;
}

export interface DashboardResumen {
  internos: { activos: number; inactivos: number; total: number };
  ubicacion: { presentes: number; fuera: number };
  alertasActivas: number;
  marcacionesHoy: number;
  porPabellon: { pabellon: string; internos: number }[];
  generadoEn: string;
}

// Resultado de procesar una imagen de huella (en el navegador).
export interface CapturaHuella {
  huellaToken: string; // SHA-256 de la imagen → código único e irrepetible (match exacto)
  huellaHash: string; // dHash perceptual → comparación por similitud
  huellaImagen: string; // data URL de la imagen (para mostrar/guardar)
  nombreArchivo: string;
}

// Resultado de identificar una huella por similitud.
export interface IdentificacionResultado {
  encontrado: boolean;
  distancia: number | null;
  similitud?: number;
  interno?: {
    id: string;
    nombre: string;
    apellido: string;
    codigoUnico: string;
    estado: string;
    foto?: string | null;
    celda?: { codigo: string; pabellon?: { nombre: string } | null } | null;
  };
}

// Etiquetas legibles para los cargos.
export const ETIQUETA_CARGO: Record<RolPersonal, string> = {
  DIRECTOR: 'Director del Penal',
  JEFE_SEGURIDAD: 'Jefe de Seguridad',
  SUPERVISOR: 'Supervisor de Pabellón',
  GUARDIA: 'Guardia',
  ADMINISTRATIVO: 'Administrativo',
  TECNOLOGIA: 'Tecnología / TI',
};
