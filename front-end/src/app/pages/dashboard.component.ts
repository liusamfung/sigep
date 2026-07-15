import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { RealtimeService } from '../core/realtime.service';
import { ToastService } from '../core/toast.service';
import { OPERACION_ASISTENCIA } from '../core/roles';
import { DashboardResumen } from '../core/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  template: `
    <div class="flex items-center justify-between mb-5">
      <p class="text-slate-500 text-sm">Monitoreo en tiempo real del establecimiento penitenciario</p>
      @if (puedePaseDeLista()) {
        <button (click)="ejecutarPaseDeLista()" [disabled]="ejecutando()" class="px-4 py-2 rounded-lg bg-[#0E1B2E] hover:bg-[#14263E] text-white text-sm font-semibold disabled:opacity-60">
          {{ ejecutando() ? 'Ejecutando…' : 'Ejecutar pase de lista' }}
        </button>
      }
    </div>

    @if (data(); as d) {
      <!-- Tarjetas -->
      <div class="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <div class="bg-white rounded-xl border border-slate-200 p-4">
          <div class="flex items-center gap-2 text-slate-500"><span class="w-2 h-2 rounded-full bg-slate-400"></span><span class="text-xs font-medium">Internos activos</span></div>
          <div class="text-3xl font-bold text-slate-800 mt-1">{{ d.internos.activos }}</div>
          <div class="text-xs text-slate-400 mt-0.5">{{ d.internos.total }} en total</div>
        </div>
        <div class="bg-white rounded-xl border border-slate-200 p-4">
          <div class="flex items-center gap-2 text-emerald-600"><span class="w-2 h-2 rounded-full bg-emerald-500"></span><span class="text-xs font-medium">Presentes</span></div>
          <div class="text-3xl font-bold text-emerald-600 mt-1">{{ d.ubicacion.presentes }}</div>
          <div class="text-xs text-slate-400 mt-0.5">dentro de su celda</div>
        </div>
        <div class="bg-white rounded-xl border border-slate-200 p-4">
          <div class="flex items-center gap-2 text-amber-500"><span class="w-2 h-2 rounded-full bg-amber-500"></span><span class="text-xs font-medium">Fuera de celda</span></div>
          <div class="text-3xl font-bold text-amber-500 mt-1">{{ d.ubicacion.fuera }}</div>
          <div class="text-xs text-slate-400 mt-0.5">han salido hoy</div>
        </div>
        <div class="bg-white rounded-xl border border-slate-200 p-4">
          <div class="flex items-center gap-2 text-red-500"><span class="w-2 h-2 rounded-full bg-red-500"></span><span class="text-xs font-medium">Alertas activas</span></div>
          <div class="text-3xl font-bold text-red-500 mt-1">{{ d.alertasActivas }}</div>
          <div class="text-xs text-slate-400 mt-0.5">sin atender</div>
        </div>
        <div class="bg-white rounded-xl border border-slate-200 p-4">
          <div class="flex items-center gap-2 text-[#4D8BF0]"><span class="w-2 h-2 rounded-full bg-[#4D8BF0]"></span><span class="text-xs font-medium">Marcaciones hoy</span></div>
          <div class="text-3xl font-bold text-[#4D8BF0] mt-1">{{ d.marcacionesHoy }}</div>
          <div class="text-xs text-slate-400 mt-0.5">registradas</div>
        </div>
      </div>

      <div class="grid lg:grid-cols-3 gap-6">
        <!-- Anillo de ocupación -->
        <div class="bg-white rounded-xl border border-slate-200 p-5">
          <h2 class="font-semibold text-slate-800 mb-4">Ubicación actual</h2>
          <div class="flex items-center gap-5">
            <div class="relative w-32 h-32 shrink-0">
              <div class="w-32 h-32 rounded-full" [style.background]="anillo(d)"></div>
              <div class="absolute inset-3 bg-white rounded-full grid place-items-center">
                <div class="text-center">
                  <div class="text-2xl font-bold text-slate-800">{{ pctPresentes(d) }}%</div>
                  <div class="text-[10px] text-slate-400 uppercase tracking-wide">dentro</div>
                </div>
              </div>
            </div>
            <div class="space-y-2 text-sm">
              <div class="flex items-center gap-2"><span class="w-3 h-3 rounded-sm bg-emerald-500"></span><span class="text-slate-600">Presentes</span><b class="text-slate-800 ml-auto">{{ d.ubicacion.presentes }}</b></div>
              <div class="flex items-center gap-2"><span class="w-3 h-3 rounded-sm bg-amber-500"></span><span class="text-slate-600">Fuera</span><b class="text-slate-800 ml-auto">{{ d.ubicacion.fuera }}</b></div>
            </div>
          </div>
        </div>

        <!-- Ocupación por pabellón -->
        <div class="bg-white rounded-xl border border-slate-200 p-5">
          <h2 class="font-semibold text-slate-800 mb-4">Ocupación por pabellón</h2>
          @if (d.porPabellon.length) {
            <div class="space-y-3">
              @for (p of d.porPabellon; track p.pabellon) {
                <div>
                  <div class="flex justify-between text-sm mb-1"><span class="text-slate-700 font-medium">{{ p.pabellon }}</span><span class="text-slate-500">{{ p.internos }}</span></div>
                  <div class="h-2.5 bg-slate-100 rounded-full overflow-hidden"><div class="h-full bg-[#4D8BF0] rounded-full" [style.width.%]="porcentaje(p.internos, d.internos.activos)"></div></div>
                </div>
              }
            </div>
          } @else { <p class="text-sm text-slate-400 italic">Aún no hay pabellones con internos.</p> }
        </div>

        <!-- Feed en vivo -->
        <div class="bg-white rounded-xl border border-slate-200 p-5">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-semibold text-slate-800">Marcaciones en vivo</h2>
            <span class="flex items-center gap-1.5 text-xs" [class.text-emerald-600]="rt.conectado()" [class.text-slate-400]="!rt.conectado()">
              <span class="w-1.5 h-1.5 rounded-full" [class.bg-emerald-500]="rt.conectado()" [class.bg-slate-300]="!rt.conectado()"></span>{{ rt.conectado() ? 'en vivo' : 'sin conexión' }}
            </span>
          </div>
          @if (feed().length) {
            <div class="space-y-2 max-h-64 overflow-y-auto">
              @for (m of feed(); track m.asistenciaId) {
                <div class="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 border border-slate-100">
                  <span class="text-[10px] font-bold px-1.5 py-0.5 rounded-full" [class]="m.tipoMovimiento === 'ENTRADA' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'">{{ m.tipoMovimiento }}</span>
                  <div class="flex-1 min-w-0"><div class="text-xs font-medium text-slate-700 truncate">{{ m.preso.nombre }} {{ m.preso.apellido }}</div><div class="text-[10px] text-slate-400">{{ m.preso.celda }}</div></div>
                  <span class="text-[10px] text-slate-400">{{ hora(m.fechaHora) }}</span>
                </div>
              }
            </div>
          } @else { <p class="text-sm text-slate-400 italic">Esperando marcaciones del lector…</p> }
        </div>
      </div>
    } @else {
      <p class="text-slate-400">Cargando…</p>
    }
  `,
})
export class DashboardComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  rt = inject(RealtimeService);

  data = signal<DashboardResumen | null>(null);
  feed = signal<any[]>([]);
  ejecutando = signal(false);

  constructor() {
    effect(() => {
      const m = this.rt.ultimaMarcacion();
      if (m) {
        this.feed.update((f) => [m, ...f].slice(0, 15));
        this.cargar();
      }
    });
    effect(() => {
      if (this.rt.ultimaAlerta()) this.cargar();
    });
  }

  ngOnInit() {
    this.cargar();
  }
  puedePaseDeLista() {
    return this.auth.tieneRol(...OPERACION_ASISTENCIA);
  }
  cargar() {
    this.api.dashboard().subscribe((d) => this.data.set(d));
  }
  ejecutarPaseDeLista() {
    this.ejecutando.set(true);
    this.api.paseDeLista().subscribe({
      next: (r) => {
        this.toast.info(`Pase de lista: ${r.presentes} presentes, ${r.ausentes} ausentes.`);
        this.cargar();
        this.ejecutando.set(false);
      },
      error: () => {
        this.toast.error('No se pudo ejecutar el pase de lista.');
        this.ejecutando.set(false);
      },
    });
  }

  pctPresentes(d: DashboardResumen): number {
    const total = d.ubicacion.presentes + d.ubicacion.fuera;
    return total > 0 ? Math.round((d.ubicacion.presentes / total) * 100) : 100;
  }
  anillo(d: DashboardResumen): string {
    const pct = this.pctPresentes(d);
    return `conic-gradient(#10b981 ${pct}%, #f59e0b 0)`;
  }
  porcentaje(v: number, total: number): number {
    return total > 0 ? Math.round((v / total) * 100) : 0;
  }
  hora(iso: string): string {
    return new Date(iso).toLocaleTimeString('es-PE');
  }
}
