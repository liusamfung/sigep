import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { ShellComponent } from './layout/shell.component';
import { ADMIN_PERSONAL, GESTION_INTERNOS } from './core/roles';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'internos',
        loadComponent: () =>
          import('./pages/internos.component').then((m) => m.InternosComponent),
      },
      {
        path: 'verificacion',
        loadComponent: () =>
          import('./pages/verificacion.component').then((m) => m.VerificacionComponent),
      },
      {
        path: 'pabellones',
        canActivate: [authGuard],
        data: { roles: GESTION_INTERNOS },
        loadComponent: () =>
          import('./pages/pabellones.component').then((m) => m.PabellonesComponent),
      },
      {
        path: 'personal',
        canActivate: [authGuard],
        data: { roles: ADMIN_PERSONAL },
        loadComponent: () =>
          import('./pages/personal.component').then((m) => m.PersonalComponent),
      },
      {
        path: 'horarios',
        loadComponent: () =>
          import('./pages/horarios.component').then((m) => m.HorariosComponent),
      },
      {
        path: 'alertas',
        loadComponent: () =>
          import('./pages/alertas.component').then((m) => m.AlertasComponent),
      },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    ],
  },
  { path: '**', redirectTo: '' },
];
