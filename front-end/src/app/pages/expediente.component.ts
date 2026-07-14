import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { GESTION_INTERNOS } from '../core/roles';
import { ExpedienteInterno } from '../core/models';

type Tab = 'datos' | 'biometria' | 'asistencias' | 'alertas';

@Component({
  selector: 'app-expediente',
  standalone: true,
  template: `
    <div class="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4" (click)="cerrar.emit()">
      <div class="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col" (click)="$event.stopPropagation()">
        @if (data(); as d) {
          <!-- Cabecera -->
          <div class="bg-[#0E1B2E] text-white p-6 flex items-start gap-5 relative">
            <button (click)="cerrar.emit()" class="absolute top-4 right-4 text-white/60 hover:text-white text-lg">✕</button>
            <div class="w-24 h-24 rounded-2xl overflow-hidden bg-[#1C3454] grid place-items-center shrink-0 ring-2 ring-white/10">
              @if (d.foto) {
                <img [src]="d.foto" alt="foto" class="w-full h-full object-cover" />
              } @else {
                <span class="text-3xl font-bold">{{ d.nombre[0] }}{{ d.apellido[0] }}</span>
              }
            </div>
            <div class="flex-1 min-w-0 pt-1">
              <div class="flex items-center gap-2">
                <h2 class="text-2xl font-bold truncate">{{ d.nombre }} {{ d.apellido }}</h2>
                <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                  [class]="d.estado === 'ACTIVO' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-300'">{{ d.estado }}</span>
              </div>
              <div class="text-[#8298b5] text-sm mt-1">Código {{ d.codigoUnico }}</div>
              <div class="text-[#8298b5] text-sm">
                @if (d.celda) { Celda {{ d.celda.codigo }} · {{ d.celda.pabellon?.nombre }} } @else { Sin ubicación }
              </div>
              <div class="flex items-center gap-3 mt-3">
                <span class="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full"
                  [class]="d.huellaToken ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/10 text-slate-400'">
                  <span class="w-1.5 h-1.5 rounded-full" [class]="d.huellaToken ? 'bg-emerald-400' : 'bg-slate-400'"></span>
                  {{ d.huellaToken ? 'Huella registrada' : 'Sin huella' }}
                </span>
                <span class="text-xs text-[#62789a]">{{ d.asistencias.length }} marcaciones · {{ d.alertas.length }} alertas</span>
              </div>
            </div>
          </div>

          <!-- Pestañas -->
          <div class="flex border-b border-slate-200 px-6 shrink-0">
            @for (t of tabs; track t.key) {
              <button (click)="tab.set(t.key)"
                class="px-4 py-3 text-sm font-medium border-b-2 -mb-px transition"
                [class]="tab() === t.key ? 'border-[#4D8BF0] text-[#4D8BF0]' : 'border-transparent text-slate-500 hover:text-slate-700'">
                {{ t.label }}
              </button>
            }
          </div>

          <!-- Contenido -->
          <div class="p-6 overflow-y-auto">
            @switch (tab()) {
              @case ('datos') {
                <dl class="grid grid-cols-2 gap-x-6 gap-y-4">
                  <div><dt class="text-xs text-slate-400">Nombre completo</dt><dd class="text-slate-800 font-medium">{{ d.nombre }} {{ d.apellido }}</dd></div>
                  <div><dt class="text-xs text-slate-400">Código / DNI</dt><dd class="text-slate-800 font-medium">{{ d.codigoUnico }}</dd></div>
                  <div><dt class="text-xs text-slate-400">Pabellón</dt><dd class="text-slate-800 font-medium">{{ d.celda?.pabellon?.nombre || '—' }}</dd></div>
                  <div><dt class="text-xs text-slate-400">Celda</dt><dd class="text-slate-800 font-medium">{{ d.celda?.codigo || '—' }}</dd></div>
                  <div><dt class="text-xs text-slate-400">Estado</dt><dd class="text-slate-800 font-medium">{{ d.estado }}</dd></div>
                  <div><dt class="text-xs text-slate-400">Registrado</dt><dd class="text-slate-800 font-medium">{{ d.createdAt ? fecha(d.createdAt) : '—' }}</dd></div>
                </dl>
              }
              @case ('biometria') {
                <div class="flex items-center gap-4 p-4 rounded-xl border" [class]="d.huellaToken ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-slate-50'">
                  <svg class="w-10 h-10" [class]="d.huellaToken ? 'text-emerald-600' : 'text-slate-400'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
                    <path d="M12 4C7 4 3.5 7.5 3.5 12v4M12 7.5c-3 0-5 2-5 5v4.5M12 11c-1 0-1.5.8-1.5 2v5M20.5 12c0-4.5-3.5-8-8.5-8M16 12v3" />
                  </svg>
                  <div>
                    <div class="font-semibold" [class]="d.huellaToken ? 'text-emerald-700' : 'text-slate-600'">
                      {{ d.huellaToken ? 'Identidad biométrica registrada' : 'Sin datos biométricos' }}
                    </div>
                    @if (d.huellaToken) {
                      <div class="text-xs text-slate-500 mt-0.5 font-mono">token: {{ d.huellaToken }}</div>
                    } @else {
                      <div class="text-xs text-slate-500 mt-0.5">Aún no se ha capturado la huella de este interno.</div>
                    }
                  </div>
                </div>
              }
              @case ('asistencias') {
                @if (d.asistencias.length) {
                  <table class="w-full text-sm">
                    <thead class="text-slate-400 text-xs uppercase"><tr><th class="text-left py-2">Fecha y hora</th><th class="text-left py-2">Movimiento</th><th class="text-left py-2">Estado</th></tr></thead>
                    <tbody class="divide-y divide-slate-100">
                      @for (a of d.asistencias; track a.id) {
                        <tr>
                          <td class="py-2 text-slate-600">{{ fecha(a.fechaHora) }}</td>
                          <td class="py-2">
                            @if (a.tipoMovimiento) {
                              <span class="text-xs font-bold px-2 py-0.5 rounded-full" [class]="a.tipoMovimiento === 'ENTRADA' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'">{{ a.tipoMovimiento }}</span>
                            } @else { <span class="text-slate-400">—</span> }
                          </td>
                          <td class="py-2 text-slate-600">{{ a.estado }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                } @else { <p class="text-sm text-slate-400 italic">Sin marcaciones registradas.</p> }
              }
              @case ('alertas') {
                @if (d.alertas.length) {
                  <div class="space-y-2">
                    @for (al of d.alertas; track al.id) {
                      <div class="flex items-start gap-3 p-3 rounded-lg bg-slate-50 border border-slate-100">
                        <span class="w-2 h-2 rounded-full mt-1.5" [class]="al.nivel === 'CRITICA' ? 'bg-red-500' : (al.nivel === 'ADVERTENCIA' ? 'bg-amber-500' : 'bg-sky-500')"></span>
                        <div class="flex-1"><p class="text-sm text-slate-700">{{ al.mensaje }}</p><span class="text-xs text-slate-400">{{ fecha(al.fechaHora) }}</span></div>
                      </div>
                    }
                  </div>
                } @else { <p class="text-sm text-slate-400 italic">Sin alertas asociadas.</p> }
              }
            }
          </div>

          <!-- Acciones -->
          @if (puedeGestionar()) {
            <div class="px-6 py-4 border-t border-slate-100 flex justify-end gap-2 shrink-0">
              @if (d.estado === 'ACTIVO') {
                <button (click)="baja(d)" class="px-4 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 border border-red-200">Dar de baja</button>
              } @else {
                <button (click)="reactivar(d)" class="px-4 py-2 rounded-lg text-sm font-medium text-emerald-600 hover:bg-emerald-50 border border-emerald-200">Reactivar</button>
              }
            </div>
          }
        } @else {
          <div class="p-16 text-center text-slate-400">Cargando expediente…</div>
        }
      </div>
    </div>
  `,
})
export class ExpedienteComponent implements OnInit {
  @Input({ required: true }) internoId!: string;
  @Output() cerrar = new EventEmitter<void>();
  @Output() cambio = new EventEmitter<void>();

  private api = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  data = signal<ExpedienteInterno | null>(null);
  tab = signal<Tab>('datos');
  tabs: { key: Tab; label: string }[] = [
    { key: 'datos', label: 'Datos' },
    { key: 'biometria', label: 'Biometría' },
    { key: 'asistencias', label: 'Asistencias' },
    { key: 'alertas', label: 'Alertas' },
  ];
  puedeGestionar = computed(() => this.auth.tieneRol(...GESTION_INTERNOS));

  ngOnInit() {
    this.cargar();
  }
  cargar() {
    this.api.expediente(this.internoId).subscribe((d) => this.data.set(d));
  }
  baja(d: ExpedienteInterno) {
    this.api.bajaInterno(d.id).subscribe(() => {
      this.toast.info(`${d.nombre} dado de baja.`);
      this.cargar();
      this.cambio.emit();
    });
  }
  reactivar(d: ExpedienteInterno) {
    this.api.reactivarInterno(d.id).subscribe(() => {
      this.toast.info(`${d.nombre} reactivado.`);
      this.cargar();
      this.cambio.emit();
    });
  }
  fecha(iso: string) {
    return new Date(iso).toLocaleString('es-PE');
  }
}
