import { SetMetadata } from '@nestjs/common';
import { RolPersonal } from '@prisma/client';

export const ROLES_KEY = 'roles';

/** Restringe un endpoint a los cargos indicados. */
export const Roles = (...roles: RolPersonal[]) => SetMetadata(ROLES_KEY, roles);
