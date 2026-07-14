import { RolPersonal } from './models';

// Grupos de cargos (deben coincidir con la matriz de permisos del backend).
export const GESTION_INTERNOS: RolPersonal[] = [
  'DIRECTOR',
  'JEFE_SEGURIDAD',
  'ADMINISTRATIVO',
  'TECNOLOGIA',
];

export const ADMIN_PERSONAL: RolPersonal[] = [
  'DIRECTOR',
  'JEFE_SEGURIDAD',
  'TECNOLOGIA',
];

export const OPERACION_ASISTENCIA: RolPersonal[] = [
  'DIRECTOR',
  'JEFE_SEGURIDAD',
  'SUPERVISOR',
  'GUARDIA',
];

export const GESTION_HORARIOS: RolPersonal[] = [
  'DIRECTOR',
  'JEFE_SEGURIDAD',
  'SUPERVISOR',
  'TECNOLOGIA',
];
