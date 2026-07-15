import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { RolPersonal } from './models';

/** Protege rutas: exige sesión y, opcionalmente, cargos concretos (data.roles). */
export const authGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    router.navigate(['/login']);
    return false;
  }

  const roles = route.data?.['roles'] as RolPersonal[] | undefined;
  if (roles && roles.length > 0 && !auth.tieneRol(...roles)) {
    router.navigate(['/dashboard']);
    return false;
  }
  return true;
};
