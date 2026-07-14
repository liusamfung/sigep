import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { ToastService } from '../core/toast.service';
import { ETIQUETA_CARGO, Pabellon, PersonalItem, RolPersonal } from '../core/models';

@Component({
  selector: 'app-personal',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="flex items-center justify-between mb-5">
      <p class="text-slate-500 text-sm">Personal de seguridad, cuentas de acceso y asignación de guardias.</p>
      <button (click)="modal.set(true)" class="px-4 py-2 rounded-lg bg-[#4D8BF0] hover:bg-[#3B7AE0] text-white text-sm font-semibold">+ Registrar personal</button>
    </div>

    <div class="grid md:grid-cols-2 gap-4">
      @for (p of personal(); track p.id) {
        <div class="bg-white rounded-xl border border-slate-200 p-4">
          <div class="flex items-start justify-between">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full bg-[#1C3454] text-white grid place-items-center text-sm font-bold">{{ p.nombre[0] }}{{ p.apellido[0] }}</div>
              <div>
                <div class="font-semibold text-slate-800">{{ p.nombre }} {{ p.apellido }}</div>
                <div class="text-xs text-slate-500">{{ '@' }}{{ p.usuario }} · {{ etiqueta(p.cargo) }}</div>
              </div>
            </div>
            <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{{ p.codigo }}</span>
          </div>

          <!-- Asignaciones -->
          <div class="mt-3 pt-3 border-t border-slate-100">
            <div class="text-xs font-medium text-slate-500 mb-2">Pabellones asignados</div>
            @if (p.asignaciones?.length) {
              <div class="flex flex-wrap gap-1.5 mb-2">
                @for (a of (p.asignaciones ?? []); track a.id) {
                  <span class="inline-flex items-center gap-1 text-xs bg-slate-100 rounded-full pl-2.5 pr-1 py-0.5">
                    {{ a.pabellon?.nombre }} · {{ turnoLabel(a.turno) }}
                    <button (click)="quitar(a.id)" class="text-slate-400 hover:text-red-500 w-4">✕</button>
                  </span>
                }
              </div>
            } @else {
              <p class="text-xs text-slate-400 italic mb-2">Sin asignaciones.</p>
            }
            <div class="flex gap-1.5">
              <select [(ngModel)]="asignarPabellon[p.id]" class="flex-1 text-xs px-2 py-1.5 rounded-lg border border-slate-300 bg-white">
                <option value="">Pabellón…</option>
                @for (pb of pabellones(); track pb.id) { <option [value]="pb.id">{{ pb.nombre }}</option> }
              </select>
              <select [(ngModel)]="asignarTurno[p.id]" class="text-xs px-2 py-1.5 rounded-lg border border-slate-300 bg-white">
                <option value="MANANA">Mañana</option>
                <option value="TARDE">Tarde</option>
                <option value="NOCHE">Noche</option>
              </select>
              <button (click)="asignar(p)" class="text-xs px-2.5 py-1.5 rounded-lg bg-[#0E1B2E] text-white font-medium">Asignar</button>
            </div>
          </div>
        </div>
      } @empty {
        <div class="col-span-full bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400">No hay personal registrado.</div>
      }
    </div>

    <!-- Modal registro -->
    @if (modal()) {
      <div class="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-4" (click)="modal.set(false)">
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md" (click)="$event.stopPropagation()">
          <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 class="font-bold text-slate-800">Registrar personal</h2>
            <button (click)="modal.set(false)" class="text-slate-400 hover:text-slate-600">✕</button>
          </div>
          <div class="p-6 space-y-3">
            <div class="grid grid-cols-2 gap-3">
              <div><label class="block text-sm font-medium text-slate-700 mb-1">Nombre</label><input [(ngModel)]="nombre" class="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#4D8BF0]" /></div>
              <div><label class="block text-sm font-medium text-slate-700 mb-1">Apellido</label><input [(ngModel)]="apellido" class="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#4D8BF0]" /></div>
            </div>
            <div><label class="block text-sm font-medium text-slate-700 mb-1">Código de empleado</label><input [(ngModel)]="codigo" placeholder="Ej: EMP002" class="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#4D8BF0]" /></div>
            <div><label class="block text-sm font-medium text-slate-700 mb-1">Cargo</label>
              <select [(ngModel)]="cargo" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white outline-none focus:border-[#4D8BF0]">
                @for (c of cargos; track c.v) { <option [value]="c.v">{{ c.label }}</option> }
              </select>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div><label class="block text-sm font-medium text-slate-700 mb-1">Usuario</label><input [(ngModel)]="usuario" autocomplete="off" class="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#4D8BF0]" /></div>
              <div><label class="block text-sm font-medium text-slate-700 mb-1">Contraseña</label><input [(ngModel)]="password" type="password" autocomplete="new-password" class="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#4D8BF0]" /></div>
            </div>
          </div>
          <div class="px-6 py-4 border-t border-slate-100 flex justify-end gap-2">
            <button (click)="modal.set(false)" class="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100">Cancelar</button>
            <button (click)="guardar()" [disabled]="guardando()" class="px-4 py-2 rounded-lg bg-[#4D8BF0] hover:bg-[#3B7AE0] text-white text-sm font-semibold disabled:opacity-60">{{ guardando() ? 'Guardando…' : 'Registrar' }}</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class PersonalComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  personal = signal<PersonalItem[]>([]);
  pabellones = signal<Pabellon[]>([]);
  modal = signal(false);
  guardando = signal(false);

  nombre = '';
  apellido = '';
  codigo = '';
  usuario = '';
  password = '';
  cargo: RolPersonal = 'GUARDIA';

  asignarPabellon: Record<string, string> = {};
  asignarTurno: Record<string, string> = {};

  cargos = (Object.entries(ETIQUETA_CARGO) as [RolPersonal, string][]).map(
    ([v, label]) => ({ v, label }),
  );

  ngOnInit() {
    this.cargar();
    this.api.pabellones().subscribe((p) => this.pabellones.set(p));
  }

  cargar() {
    this.api.personal().subscribe((p) => this.personal.set(p));
  }

  guardar() {
    if (!this.nombre || !this.apellido || !this.codigo || !this.usuario || !this.password) {
      this.toast.error('Completa todos los campos.');
      return;
    }
    this.guardando.set(true);
    this.api
      .crearPersonal({
        nombre: this.nombre,
        apellido: this.apellido,
        codigo: this.codigo,
        usuario: this.usuario,
        password: this.password,
        cargo: this.cargo,
      })
      .subscribe({
        next: () => {
          this.toast.exito('Personal registrado.');
          this.modal.set(false);
          this.nombre = this.apellido = this.codigo = this.usuario = this.password = '';
          this.cargo = 'GUARDIA';
          this.cargar();
          this.guardando.set(false);
        },
        error: (e) => {
          this.toast.error(e?.error?.message || 'No se pudo registrar.');
          this.guardando.set(false);
        },
      });
  }

  asignar(p: PersonalItem) {
    const pabellonId = this.asignarPabellon[p.id];
    const turno = this.asignarTurno[p.id] || 'MANANA';
    if (!pabellonId) {
      this.toast.error('Selecciona un pabellón.');
      return;
    }
    this.api.asignarGuardia(p.id, { pabellonId, turno }).subscribe({
      next: () => {
        this.toast.exito('Guardia asignado.');
        this.asignarPabellon[p.id] = '';
        this.cargar();
      },
      error: (e) => this.toast.error(e?.error?.message || 'No se pudo asignar.'),
    });
  }

  quitar(asignacionId: string) {
    this.api.quitarAsignacion(asignacionId).subscribe(() => {
      this.toast.info('Asignación eliminada.');
      this.cargar();
    });
  }

  etiqueta(c: RolPersonal) {
    return ETIQUETA_CARGO[c];
  }
  turnoLabel(t: string) {
    return t === 'MANANA' ? 'Mañana' : t === 'TARDE' ? 'Tarde' : 'Noche';
  }
}
