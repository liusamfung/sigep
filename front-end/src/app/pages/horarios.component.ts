import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { GESTION_HORARIOS } from '../core/roles';
import { Horario } from '../core/models';

@Component({
  selector: 'app-horarios',
  standalone: true,
  imports: [FormsModule],
  template: `
    <p class="text-slate-500 text-sm mb-5">Configura los horarios de pase de lista biométrico.</p>

    @if (puedeGestionar()) {
      <div class="bg-white rounded-xl border border-slate-200 p-4 mb-6">
        <h3 class="font-semibold text-slate-800 text-sm mb-3">Nuevo horario</h3>
        <div class="flex flex-wrap items-end gap-3">
          <div class="flex-1 min-w-48">
            <label class="block text-xs text-slate-500 mb-1">Nombre</label>
            <input [(ngModel)]="nombre" placeholder="Ej: Pase de lista matutino" class="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#4D8BF0]" />
          </div>
          <div>
            <label class="block text-xs text-slate-500 mb-1">Inicio</label>
            <input type="time" [(ngModel)]="horaInicio" class="px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#4D8BF0]" />
          </div>
          <div>
            <label class="block text-xs text-slate-500 mb-1">Fin</label>
            <input type="time" [(ngModel)]="horaFin" class="px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#4D8BF0]" />
          </div>
          <button (click)="crear()" class="px-4 py-2 rounded-lg bg-[#4D8BF0] hover:bg-[#3B7AE0] text-white text-sm font-semibold">Agregar</button>
        </div>
      </div>
    }

    <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
      @for (h of horarios(); track h.id) {
        <div class="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
          <div>
            <div class="font-semibold text-slate-800">{{ h.nombre }}</div>
            <div class="text-sm text-slate-500 mt-0.5">{{ h.horaInicio }} — {{ h.horaFin }}</div>
          </div>
          <div class="flex items-center gap-2">
            <button (click)="toggle(h)" [disabled]="!puedeGestionar()"
              class="text-xs font-semibold px-2.5 py-1 rounded-full disabled:opacity-60"
              [class]="h.activo ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'">
              {{ h.activo ? 'Activo' : 'Inactivo' }}
            </button>
            @if (puedeGestionar()) {
              <button (click)="eliminar(h)" class="text-slate-400 hover:text-red-500">✕</button>
            }
          </div>
        </div>
      } @empty {
        <div class="col-span-full bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400">No hay horarios configurados.</div>
      }
    </div>
  `,
})
export class HorariosComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  horarios = signal<Horario[]>([]);
  nombre = '';
  horaInicio = '06:00';
  horaFin = '06:30';

  puedeGestionar = computed(() => this.auth.tieneRol(...GESTION_HORARIOS));

  ngOnInit() {
    this.cargar();
  }
  cargar() {
    this.api.horarios().subscribe((h) => this.horarios.set(h));
  }
  crear() {
    if (!this.nombre.trim()) {
      this.toast.error('Indica el nombre del horario.');
      return;
    }
    this.api
      .crearHorario({ nombre: this.nombre.trim(), horaInicio: this.horaInicio, horaFin: this.horaFin })
      .subscribe({
        next: () => {
          this.toast.exito('Horario creado.');
          this.nombre = '';
          this.cargar();
        },
        error: (e) => this.toast.error(e?.error?.message || 'No se pudo crear.'),
      });
  }
  toggle(h: Horario) {
    this.api.toggleHorario(h.id).subscribe(() => this.cargar());
  }
  eliminar(h: Horario) {
    this.api.eliminarHorario(h.id).subscribe(() => {
      this.toast.info('Horario eliminado.');
      this.cargar();
    });
  }
}
