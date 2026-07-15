import { Component, inject, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { FingerprintService } from '../core/fingerprint.service';
import { ToastService } from '../core/toast.service';
import { IdentificacionResultado } from '../core/models';
import { ExpedienteComponent } from './expediente.component';

@Component({
  selector: 'app-verificacion',
  standalone: true,
  imports: [ExpedienteComponent],
  template: `
    <p class="text-slate-500 text-sm mb-5">
      Sube una imagen de huella dactilar. El sistema la compara por similitud con las huellas
      registradas y, si coincide, muestra al interno.
    </p>

    <div class="grid lg:grid-cols-2 gap-6 max-w-4xl">
      <!-- Panel de carga -->
      <div class="bg-white rounded-xl border border-slate-200 p-6">
        <h2 class="font-semibold text-slate-800 mb-4">Huella a verificar</h2>

        @if (imagen(); as img) {
          <div class="rounded-xl border border-slate-200 bg-slate-50 p-4 grid place-items-center">
            <img [src]="img" alt="huella" class="max-h-56 object-contain" />
          </div>
          <div class="text-xs text-slate-400 mt-2 truncate">{{ nombreArchivo() }}</div>
          <button (click)="reset()" class="mt-4 w-full py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-medium text-slate-700">Verificar otra huella</button>
        } @else {
          <input type="file" accept="image/*" (change)="onImagen($event)" hidden #fileInput />
          <button (click)="fileInput.click()"
            class="w-full rounded-xl border-2 border-dashed border-slate-300 hover:border-[#4D8BF0] bg-slate-50 hover:bg-slate-100 transition py-12 grid place-items-center gap-3">
            <svg class="w-14 h-14 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M12 4C7 4 3.5 7.5 3.5 12v4M12 7.5c-3 0-5 2-5 5v4.5M12 11c-1 0-1.5.8-1.5 2v5M20.5 12c0-4.5-3.5-8-8.5-8M16 12v3" /></svg>
            <span class="text-sm font-semibold text-slate-600">Subir imagen de huella</span>
            <span class="text-xs text-slate-400">JPG / PNG</span>
          </button>
        }
      </div>

      <!-- Panel de resultado -->
      <div class="bg-white rounded-xl border border-slate-200 p-6">
        <h2 class="font-semibold text-slate-800 mb-4">Resultado</h2>

        @if (verificando()) {
          <div class="grid place-items-center py-12 text-slate-400">
            <svg class="w-10 h-10 animate-pulse text-[#4D8BF0]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M12 4C7 4 3.5 7.5 3.5 12v4M12 7.5c-3 0-5 2-5 5v4.5M12 11c-1 0-1.5.8-1.5 2v5M20.5 12c0-4.5-3.5-8-8.5-8M16 12v3" /></svg>
            <p class="text-sm mt-3">Comparando con la base de datos…</p>
          </div>
        } @else if (resultado(); as r) {
          @if (r.encontrado && r.interno; as sinuse) {
            <div class="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
              <div class="flex items-center gap-2 text-emerald-700 font-semibold mb-4">
                <span class="w-6 h-6 rounded-full bg-emerald-500 text-white grid place-items-center text-xs">✓</span>
                Interno identificado
              </div>
              <div class="flex items-center gap-4">
                <div class="w-20 h-20 rounded-xl overflow-hidden bg-[#1C3454] text-white grid place-items-center text-xl font-bold shrink-0">
                  @if (r.interno!.foto) { <img [src]="r.interno!.foto" class="w-full h-full object-cover" alt="" /> }
                  @else { {{ r.interno!.nombre[0] }}{{ r.interno!.apellido[0] }} }
                </div>
                <div class="min-w-0">
                  <div class="text-lg font-bold text-slate-800 truncate">{{ r.interno!.nombre }} {{ r.interno!.apellido }}</div>
                  <div class="text-sm text-slate-500">Código {{ r.interno!.codigoUnico }}</div>
                  <div class="text-sm text-slate-500">
                    @if (r.interno!.celda) { {{ r.interno!.celda!.codigo }} · {{ r.interno!.celda!.pabellon?.nombre }} } @else { Sin ubicación }
                  </div>
                </div>
              </div>
              <div class="flex items-center justify-between mt-4 pt-4 border-t border-emerald-200">
                <span class="text-sm text-slate-600">Similitud: <b class="text-emerald-700">{{ r.similitud }}%</b></span>
                <button (click)="expedienteId.set(r.interno!.id)" class="px-4 py-2 rounded-lg bg-[#0E1B2E] hover:bg-[#14263E] text-white text-sm font-semibold">Ver expediente</button>
              </div>
            </div>
          } @else {
            <div class="rounded-xl border border-amber-200 bg-amber-50 p-8 text-center">
              <div class="w-12 h-12 rounded-full bg-amber-100 text-amber-600 grid place-items-center text-2xl mx-auto mb-3">!</div>
              <div class="font-semibold text-amber-700">Huella no reconocida</div>
              <p class="text-sm text-slate-500 mt-1">Ningún interno registrado coincide con esta huella.</p>
              @if (r.distancia !== null) { <p class="text-xs text-slate-400 mt-2">Diferencia mínima encontrada: {{ r.distancia }}/64 bits</p> }
            </div>
          }
        } @else {
          <div class="grid place-items-center py-12 text-slate-400 text-center">
            <svg class="w-10 h-10 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4-4" /></svg>
            <p class="text-sm mt-3">Sube una huella para comenzar la verificación.</p>
          </div>
        }
      </div>
    </div>

    @if (expedienteId(); as id) {
      <app-expediente [internoId]="id" (cerrar)="expedienteId.set(null)" />
    }
  `,
})
export class VerificacionComponent {
  private api = inject(ApiService);
  private fp = inject(FingerprintService);
  private toast = inject(ToastService);

  imagen = signal<string | null>(null);
  nombreArchivo = signal('');
  verificando = signal(false);
  resultado = signal<IdentificacionResultado | null>(null);
  expedienteId = signal<string | null>(null);

  async onImagen(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.resultado.set(null);
    this.nombreArchivo.set(file.name);
    try {
      const cap = await this.fp.procesarImagen(file);
      this.imagen.set(cap.huellaImagen);
      this.verificando.set(true);
      this.api.identificar(cap.huellaHash).subscribe({
        next: (r) => {
          this.resultado.set(r);
          this.verificando.set(false);
        },
        error: () => {
          this.toast.error('No se pudo verificar la huella.');
          this.verificando.set(false);
        },
      });
    } catch {
      this.toast.error('No se pudo procesar la imagen.');
    }
  }

  reset() {
    this.imagen.set(null);
    this.nombreArchivo.set('');
    this.resultado.set(null);
  }
}
