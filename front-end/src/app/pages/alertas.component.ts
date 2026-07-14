import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { RealtimeService } from '../core/realtime.service';
import { ToastService } from '../core/toast.service';
import { Alerta } from '../core/models';

@Component({
  selector: 'app-alertas',
  standalone: true,
  template: `
    <div class="flex items-center justify-between mb-5">
      <div class="flex items-center gap-2">
        <button (click)="setFiltro(false)" class="text-sm px-3 py-1.5 rounded-lg font-medium" [class]="!soloActivas() ? 'bg-[#0E1B2E] text-white' : 'bg-white border border-slate-300 text-slate-600'">Todas</button>
        <button (click)="setFiltro(true)" class="text-sm px-3 py-1.5 rounded-lg font-medium" [class]="soloActivas() ? 'bg-[#0E1B2E] text-white' : 'bg-white border border-slate-300 text-slate-600'">Sin leer</button>
      </div>
      <button (click)="marcarTodas()" class="text-sm px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 font-medium hover:bg-slate-50">Marcar todas como leídas</button>
    </div>

    <div class="space-y-2">
      @for (a of alertas(); track a.id) {
        <div class="bg-white rounded-xl border border-slate-200 p-4 flex items-start gap-3" [class.opacity-60]="a.leida">
          <div class="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
            [class]="a.nivel === 'CRITICA' ? 'bg-red-500' : (a.nivel === 'ADVERTENCIA' ? 'bg-amber-500' : 'bg-sky-500')"></div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2">
              <span class="text-xs font-bold px-2 py-0.5 rounded-full"
                [class]="a.nivel === 'CRITICA' ? 'bg-red-100 text-red-700' : (a.nivel === 'ADVERTENCIA' ? 'bg-amber-100 text-amber-700' : 'bg-sky-100 text-sky-700')">
                {{ a.tipo }}
              </span>
              <span class="text-xs text-slate-400">{{ fecha(a.fechaHora) }}</span>
              @if (!a.leida) { <span class="text-xs font-semibold text-[#4D8BF0]">● nueva</span> }
            </div>
            <p class="text-sm text-slate-700 mt-1">{{ a.mensaje }}</p>
          </div>
          @if (!a.leida) {
            <button (click)="marcarLeida(a)" class="text-xs font-medium text-slate-500 hover:text-slate-700 shrink-0">Marcar leída</button>
          }
        </div>
      } @empty {
        <div class="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400">No hay alertas{{ soloActivas() ? ' sin leer' : '' }}.</div>
      }
    </div>
  `,
})
export class AlertasComponent implements OnInit {
  private api = inject(ApiService);
  private rt = inject(RealtimeService);
  private toast = inject(ToastService);

  alertas = signal<Alerta[]>([]);
  soloActivas = signal(false);

  constructor() {
    // Recargar cuando llega una alerta nueva por WebSocket.
    effect(() => {
      if (this.rt.ultimaAlerta()) this.cargar();
    });
  }

  ngOnInit() {
    this.cargar();
  }
  setFiltro(v: boolean) {
    this.soloActivas.set(v);
    this.cargar();
  }
  cargar() {
    this.api.alertas(this.soloActivas()).subscribe((a) => this.alertas.set(a));
  }
  marcarLeida(a: Alerta) {
    this.api.marcarAlertaLeida(a.id).subscribe(() => this.cargar());
  }
  marcarTodas() {
    this.api.marcarTodasLeidas().subscribe((r) => {
      this.toast.info(`${r.actualizadas} alerta(s) marcadas como leídas.`);
      this.cargar();
    });
  }
  fecha(iso: string): string {
    return new Date(iso).toLocaleString('es-PE');
  }
}
