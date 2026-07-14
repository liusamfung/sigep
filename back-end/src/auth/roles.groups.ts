import { RolPersonal } from '@prisma/client';

/**
 * Grupos de cargos reutilizables para los guards de autorización (@Roles).
 * Centraliza la matriz de permisos del sistema SIGEP.
 */

// Gestión de internos, pabellones y celdas.
export const GESTION_INTERNOS: RolPersonal[] = [
  RolPersonal.DIRECTOR,
  RolPersonal.JEFE_SEGURIDAD,
  RolPersonal.ADMINISTRATIVO,
  RolPersonal.TECNOLOGIA,
];

// Administración de personal y cuentas (sensible).
export const ADMIN_PERSONAL: RolPersonal[] = [
  RolPersonal.DIRECTOR,
  RolPersonal.JEFE_SEGURIDAD,
  RolPersonal.TECNOLOGIA,
];

// Operación de asistencia y pase de lista.
export const OPERACION_ASISTENCIA: RolPersonal[] = [
  RolPersonal.DIRECTOR,
  RolPersonal.JEFE_SEGURIDAD,
  RolPersonal.SUPERVISOR,
  RolPersonal.GUARDIA,
];

// Configuración de horarios de pase de lista.
export const GESTION_HORARIOS: RolPersonal[] = [
  RolPersonal.DIRECTOR,
  RolPersonal.JEFE_SEGURIDAD,
  RolPersonal.SUPERVISOR,
  RolPersonal.TECNOLOGIA,
];
