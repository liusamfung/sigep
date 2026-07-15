import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { RealtimeService } from '../core/realtime.service';
import { ETIQUETA_CARGO, RolPersonal } from '../core/models';
import { ADMIN_PERSONAL, GESTION_INTERNOS } from '../core/roles';

interface MenuItem {
  path: string;
  label: string;
  grupo: string;
  icon: string;
  roles: RolPersonal[];
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="flex min-h-screen bg-slate-100">
      <!-- Sidebar -->
      <aside class="w-64 bg-[#0E1B2E] text-[#C7D4E3] flex flex-col fixed h-screen z-20">
        <div class="px-5 py-5 flex items-center gap-3 border-b border-white/5">
          <div class="w-9 h-9 rounded-lg bg-[#4D8BF0] grid place-items-center text-white font-bold shadow">S</div>
          <div>
            <div class="text-white font-bold tracking-tight leading-none">SIGEP</div>
            <div class="text-[10px] text-[#62789a] mt-0.5 uppercase tracking-wider">Penal de Ancón</div>
          </div>
        </div>

        <nav class="flex-1 overflow-y-auto py-3 px-2.5">
          @for (grupo of gruposVisibles(); track grupo) {
            <div class="text-[10px] tracking-[1.4px] uppercase text-[#62789a] font-bold px-3 mt-4 mb-1.5">{{ grupo }}</div>
            @for (item of itemsDe(grupo); track item.path) {
              <a
                [routerLink]="item.path"
                routerLinkActive="bg-[#1C3454] text-white"
                class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#B6C5D8] hover:bg-white/5 hover:text-white transition"
              >
                <svg class="w-[18px] h-[18px] shrink-0 opacity-85" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path [attr.d]="item.icon" />
                </svg>
                {{ item.label }}
              </a>
            }
          }
        </nav>

        <div class="px-3 py-3 border-t border-white/5 flex items-center gap-3">
          <div class="w-9 h-9 rounded-full bg-[#1C3454] grid place-items-center text-white font-bold text-xs">{{ iniciales() }}</div>
          <div class="flex-1 min-w-0">
            <div class="text-white text-sm font-medium truncate">{{ auth.usuario()?.nombre }} {{ auth.usuario()?.apellido }}</div>
            <div class="text-[#62789a] text-[11px] truncate">{{ cargoLabel() }}</div>
          </div>
          <button (click)="salir()" title="Cerrar sesión" class="text-[#8298b5] hover:text-white p-1.5 rounded-md hover:bg-white/5">
            <svg class="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
            </svg>
          </button>
        </div>
      </aside>

      <!-- Contenido -->
      <div class="flex-1 ml-64 flex flex-col">
        <header class="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-10">
          <h1 class="text-lg font-bold text-slate-800">{{ titulo() }}</h1>
          <div class="flex items-center gap-4">
            <span class="flex items-center gap-1.5 text-xs font-medium" [class.text-emerald-600]="rt.conectado()" [class.text-slate-400]="!rt.conectado()">
              <span class="w-2 h-2 rounded-full" [class.bg-emerald-500]="rt.conectado()" [class.bg-slate-300]="!rt.conectado()"></span>
              {{ rt.conectado() ? 'En vivo' : 'Sin conexión' }}
            </span>
            <span class="text-sm text-slate-500 tabular-nums font-mono">{{ reloj() }}</span>
          </div>
        </header>

        <main class="flex-1 p-6"><router-outlet /></main>
      </div>
    </div>
  `,
})
export class ShellComponent implements OnInit, OnDestroy {
  auth = inject(AuthService);
  rt = inject(RealtimeService);
  private router = inject(Router);
  private timer?: ReturnType<typeof setInterval>;

  reloj = signal(this.horaActual());
  private rutaActual = signal(this.router.url);

  private menu: MenuItem[] = [
    { path: '/dashboard', label: 'Dashboard', grupo: 'Principal', roles: [], icon: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z' },
    { path: '/internos', label: 'Internos', grupo: 'Gestión', roles: [], icon: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 0 0-3-3.87' },
    { path: '/pabellones', label: 'Pabellones y Celdas', grupo: 'Gestión', roles: GESTION_INTERNOS, icon: 'M3 21h18M6 21V7l6-4 6 4v14M10 9h.01M14 9h.01M10 13h.01M14 13h.01' },
    { path: '/personal', label: 'Personal', grupo: 'Gestión', roles: ADMIN_PERSONAL, icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' },
    { path: '/verificacion', label: 'Verificar Huella', grupo: 'Control Biométrico', roles: [], icon: 'M12 4C7 4 3.5 7.5 3.5 12v4M12 7.5c-3 0-5 2-5 5v4.5M12 11c-1 0-1.5.8-1.5 2v5M20.5 12c0-4.5-3.5-8-8.5-8M16 12v3' },
    { path: '/horarios', label: 'Horarios', grupo: 'Operación', roles: [], icon: 'M12 22a10 10 0 100-20 10 10 0 000 20zM12 6v6l4 2' },
    { path: '/alertas', label: 'Alertas', grupo: 'Operación', roles: [], icon: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0' },
  ];

  itemsVisibles = computed(() =>
    this.menu.filter((m) => this.auth.tieneRol(...m.roles)),
  );
  gruposVisibles = computed(() => [
    ...new Set(this.itemsVisibles().map((m) => m.grupo)),
  ]);
  titulo = computed(() => {
    const url = this.rutaActual();
    return this.menu.find((m) => url.startsWith(m.path))?.label ?? 'SIGEP';
  });
  cargoLabel = computed(() => {
    const c = this.auth.usuario()?.cargo;
    return c ? ETIQUETA_CARGO[c] : '';
  });
  iniciales = computed(() => {
    const u = this.auth.usuario();
    return u ? (u.nombre[0] ?? '') + (u.apellido[0] ?? '') : '';
  });

  itemsDe(grupo: string) {
    return this.itemsVisibles().filter((m) => m.grupo === grupo);
  }

  ngOnInit() {
    this.rt.conectar();
    this.timer = setInterval(() => this.reloj.set(this.horaActual()), 1000);
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => this.rutaActual.set(this.router.url));
  }

  ngOnDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  salir() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  private horaActual(): string {
    return new Date().toLocaleTimeString('es-PE');
  }
}
