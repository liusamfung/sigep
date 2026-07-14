import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { FingerprintService } from '../core/fingerprint.service';
import { ToastService } from '../core/toast.service';
import { GESTION_INTERNOS } from '../core/roles';
import { archivoAFotoDataUrl } from '../core/image.util';
import { CapturaHuella, Celda, Interno, Pabellon } from '../core/models';
import { ExpedienteComponent } from './expediente.component';

@Component({
  selector: 'app-internos',
  standalone: true,
  imports: [FormsModule, ExpedienteComponent],
  template: `
    <!-- Estadísticas -->
    <div class="grid grid-cols-3 gap-4 mb-5">
      <div class="bg-white rounded-xl border border-slate-200 p-4">
        <div class="text-xs text-slate-500 font-medium">Total internos</div>
        <div class="text-2xl font-bold text-slate-800 mt-0.5">{{ internosRaw().length }}</div>
      </div>
      <div class="bg-white rounded-xl border border-slate-200 p-4">
        <div class="text-xs text-slate-500 font-medium">Activos</div>
        <div class="text-2xl font-bold text-emerald-600 mt-0.5">{{ conteoActivos() }}</div>
      </div>
      <div class="bg-white rounded-xl border border-slate-200 p-4">
        <div class="text-xs text-slate-500 font-medium">Con huella registrada</div>
        <div class="text-2xl font-bold text-[#4D8BF0] mt-0.5">{{ conteoHuella() }}</div>
      </div>
    </div>

    <!-- Barra de búsqueda y filtros -->
    <div class="bg-white rounded-xl border border-slate-200 p-3 mb-4 flex flex-wrap items-center gap-2">
      <div class="relative flex-1 min-w-56">
        <svg class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4-4" /></svg>
        <input [ngModel]="busqueda" (ngModelChange)="onBuscar($event)" placeholder="Buscar por nombre, apellido o código…"
          class="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#4D8BF0]" />
      </div>
      <select [ngModel]="filtroEstado()" (ngModelChange)="setEstado($event)" class="text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white">
        <option value="">Todos los estados</option>
        <option value="ACTIVO">Activos</option>
        <option value="INACTIVO">Inactivos</option>
      </select>
      <select [ngModel]="filtroPabellon()" (ngModelChange)="filtroPabellon.set($event)" class="text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white">
        <option value="">Todos los pabellones</option>
        @for (p of pabellones(); track p.id) { <option [value]="p.id">{{ p.nombre }}</option> }
      </select>
      @if (puedeGestionar()) {
        <button (click)="abrirRegistro()" class="px-4 py-2 rounded-lg bg-[#4D8BF0] hover:bg-[#3B7AE0] text-white text-sm font-semibold">+ Registrar interno</button>
      }
    </div>

    <!-- Tabla -->
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
          <tr>
            <th class="text-left font-semibold px-4 py-3">Interno</th>
            <th class="text-left font-semibold px-4 py-3">Código</th>
            <th class="text-left font-semibold px-4 py-3">Ubicación</th>
            <th class="text-left font-semibold px-4 py-3">Huella</th>
            <th class="text-left font-semibold px-4 py-3">Estado</th>
            <th class="text-right font-semibold px-4 py-3"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (i of internos(); track i.id) {
            <tr class="hover:bg-slate-50 cursor-pointer" (click)="verExpediente(i)">
              <td class="px-4 py-2.5">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-lg overflow-hidden bg-[#1C3454] text-white grid place-items-center text-xs font-bold shrink-0">
                    @if (i.foto) { <img [src]="i.foto" class="w-full h-full object-cover" alt="" /> }
                    @else { {{ i.nombre[0] }}{{ i.apellido[0] }} }
                  </div>
                  <span class="font-medium text-slate-700">{{ i.nombre }} {{ i.apellido }}</span>
                </div>
              </td>
              <td class="px-4 py-2.5 text-slate-600">{{ i.codigoUnico }}</td>
              <td class="px-4 py-2.5 text-slate-600">@if (i.celda) { {{ i.celda.codigo }} · {{ i.celda.pabellon?.nombre }} } @else { — }</td>
              <td class="px-4 py-2.5">
                @if (i.huellaToken) { <span class="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">● Registrada</span> }
                @else { <span class="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">○ Sin huella</span> }
              </td>
              <td class="px-4 py-2.5">
                <span class="text-xs font-semibold px-2 py-0.5 rounded-full" [class]="i.estado === 'ACTIVO' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'">{{ i.estado }}</span>
              </td>
              <td class="px-4 py-2.5 text-right text-slate-300">
                <span class="text-xs text-[#4D8BF0] font-medium">Ver expediente ›</span>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="6" class="px-4 py-12 text-center text-slate-400">
              {{ busqueda ? 'No se encontraron internos con ese criterio.' : 'No hay internos registrados todavía.' }}
            </td></tr>
          }
        </tbody>
      </table>
    </div>

    <!-- Modal registro -->
    @if (registroAbierto()) {
      <div class="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-4" (click)="registroAbierto.set(false)">
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" (click)="$event.stopPropagation()">
          <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white">
            <h2 class="font-bold text-slate-800">Registrar interno</h2>
            <button (click)="registroAbierto.set(false)" class="text-slate-400 hover:text-slate-600">✕</button>
          </div>

          <div class="p-6 space-y-4">
            <!-- Foto -->
            <div class="flex items-center gap-4">
              <div class="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 grid place-items-center shrink-0">
                @if (fotoDataUrl()) { <img [src]="fotoDataUrl()" class="w-full h-full object-cover" alt="" /> }
                @else { <svg class="w-8 h-8 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg> }
              </div>
              <div>
                <input type="file" accept="image/*" (change)="onFoto($event)" hidden #fileInput />
                <button (click)="fileInput.click()" class="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-medium text-slate-700">{{ fotoDataUrl() ? 'Cambiar foto' : 'Subir foto' }}</button>
                @if (fotoDataUrl()) { <button (click)="fotoDataUrl.set(null)" class="ml-2 text-sm text-red-500">Quitar</button> }
                <p class="text-xs text-slate-400 mt-1">JPG/PNG, se recorta a cuadrado.</p>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div><label class="block text-sm font-medium text-slate-700 mb-1">Nombre</label><input [(ngModel)]="nombre" class="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#4D8BF0]" /></div>
              <div><label class="block text-sm font-medium text-slate-700 mb-1">Apellido</label><input [(ngModel)]="apellido" class="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#4D8BF0]" /></div>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div><label class="block text-sm font-medium text-slate-700 mb-1">Código / DNI</label><input [(ngModel)]="codigoUnico" class="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#4D8BF0]" /></div>
              <div><label class="block text-sm font-medium text-slate-700 mb-1">Celda</label>
                <select [(ngModel)]="celdaId" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white outline-none focus:border-[#4D8BF0]">
                  <option value="">Seleccionar…</option>
                  @for (c of celdas(); track c.id) { <option [value]="c.id">{{ c.codigo }} · {{ c.pabellon?.nombre }}</option> }
                </select>
              </div>
            </div>

            <!-- Captura de huella -->
            <div class="rounded-xl border-2 border-dashed p-4" [class]="captura() ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-slate-50'">
              <div class="flex items-center gap-4">
                <div class="w-14 h-14 rounded-xl grid place-items-center shrink-0" [class]="captura() ? 'bg-emerald-100' : 'bg-white border border-slate-200'">
                  <svg class="w-7 h-7" [class]="captura() ? 'text-emerald-600' : (capturando() ? 'text-[#4D8BF0] animate-pulse' : 'text-slate-400')" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
                    <path d="M12 4C7 4 3.5 7.5 3.5 12v4M12 7.5c-3 0-5 2-5 5v4.5M12 11c-1 0-1.5.8-1.5 2v5M20.5 12c0-4.5-3.5-8-8.5-8M16 12v3" />
                  </svg>
                </div>
                <div class="flex-1 min-w-0">
                  @if (captura(); as cap) {
                    <div class="text-sm font-semibold text-emerald-700">Huella capturada ✓</div>
                    <div class="text-xs text-slate-500">Calidad {{ cap.calidad }}% · {{ cap.simulado ? 'lector simulado' : 'lector real' }}</div>
                  } @else {
                    <div class="text-sm font-semibold text-slate-700">Datos biométricos</div>
                    <div class="text-xs text-slate-500">{{ lectorEstado() }}</div>
                  }
                </div>
                <button (click)="capturarHuella()" [disabled]="capturando()" class="px-3 py-2 rounded-lg text-sm font-semibold shrink-0 disabled:opacity-60" [class]="captura() ? 'bg-white border border-slate-300 text-slate-600' : 'bg-[#0E1B2E] text-white'">
                  {{ capturando() ? 'Capturando…' : (captura() ? 'Recapturar' : 'Conectar lector') }}
                </button>
              </div>
            </div>
          </div>

          <div class="px-6 py-4 border-t border-slate-100 flex justify-end gap-2 sticky bottom-0 bg-white">
            <button (click)="registroAbierto.set(false)" class="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100">Cancelar</button>
            <button (click)="guardar()" [disabled]="guardando()" class="px-4 py-2 rounded-lg bg-[#4D8BF0] hover:bg-[#3B7AE0] text-white text-sm font-semibold disabled:opacity-60">{{ guardando() ? 'Guardando…' : 'Registrar interno' }}</button>
          </div>
        </div>
      </div>
    }

    <!-- Expediente -->
    @if (expedienteId(); as id) {
      <app-expediente [internoId]="id" (cerrar)="expedienteId.set(null)" (cambio)="cargar()" />
    }
  `,
})
export class InternosComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private fp = inject(FingerprintService);
  private toast = inject(ToastService);

  internosRaw = signal<Interno[]>([]);
  celdas = signal<Celda[]>([]);
  pabellones = signal<Pabellon[]>([]);

  busqueda = '';
  filtroEstado = signal('');
  filtroPabellon = signal('');
  private debounce?: ReturnType<typeof setTimeout>;

  internos = computed(() => {
    const pab = this.filtroPabellon();
    return pab
      ? this.internosRaw().filter((i) => i.celda?.pabellonId === pab)
      : this.internosRaw();
  });
  conteoActivos = computed(() => this.internosRaw().filter((i) => i.estado === 'ACTIVO').length);
  conteoHuella = computed(() => this.internosRaw().filter((i) => !!i.huellaToken).length);
  puedeGestionar = computed(() => this.auth.tieneRol(...GESTION_INTERNOS));

  // Registro
  registroAbierto = signal(false);
  nombre = '';
  apellido = '';
  codigoUnico = '';
  celdaId = '';
  fotoDataUrl = signal<string | null>(null);
  captura = signal<CapturaHuella | null>(null);
  capturando = signal(false);
  guardando = signal(false);
  lectorEstado = signal('Presiona "Conectar lector" para capturar la huella.');

  // Expediente
  expedienteId = signal<string | null>(null);

  ngOnInit() {
    this.cargar();
    this.api.celdas().subscribe((c) => this.celdas.set(c));
    this.api.pabellones().subscribe((p) => this.pabellones.set(p));
  }

  cargar() {
    this.api.internos(this.filtroEstado() || undefined, this.busqueda).subscribe((i) => this.internosRaw.set(i));
  }
  onBuscar(v: string) {
    this.busqueda = v;
    clearTimeout(this.debounce);
    this.debounce = setTimeout(() => this.cargar(), 300);
  }
  setEstado(v: string) {
    this.filtroEstado.set(v);
    this.cargar();
  }

  verExpediente(i: Interno) {
    this.expedienteId.set(i.id);
  }

  async abrirRegistro() {
    this.nombre = this.apellido = this.codigoUnico = this.celdaId = '';
    this.fotoDataUrl.set(null);
    this.captura.set(null);
    this.registroAbierto.set(true);
    const est = await this.fp.estado();
    this.lectorEstado.set(est ? `Lector: ${est.lector}` : 'Agente del lector no detectado (inicia agent-python).');
  }

  async onFoto(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      this.fotoDataUrl.set(await archivoAFotoDataUrl(file));
    } catch {
      this.toast.error('No se pudo procesar la imagen.');
    }
  }

  async capturarHuella() {
    this.capturando.set(true);
    try {
      const cap = await this.fp.capturar();
      this.captura.set(cap);
      this.toast.exito(`Huella capturada (calidad ${cap.calidad}%).`);
    } catch {
      this.toast.error('No se pudo capturar. ¿Está corriendo el agente del lector (:5001)?');
    } finally {
      this.capturando.set(false);
    }
  }

  guardar() {
    if (!this.nombre || !this.apellido || !this.codigoUnico || !this.celdaId) {
      this.toast.error('Completa nombre, apellido, código y celda.');
      return;
    }
    this.guardando.set(true);
    const cap = this.captura();
    this.api
      .crearInterno({
        nombre: this.nombre,
        apellido: this.apellido,
        codigoUnico: this.codigoUnico,
        celdaId: this.celdaId,
        foto: this.fotoDataUrl(),
        huellaToken: cap?.huellaToken,
        huellaTemplate: cap?.huellaTemplate,
      })
      .subscribe({
        next: () => {
          this.toast.exito('Interno registrado correctamente.');
          this.registroAbierto.set(false);
          this.cargar();
          this.guardando.set(false);
        },
        error: (e) => {
          this.toast.error(e?.error?.message || 'No se pudo registrar el interno.');
          this.guardando.set(false);
        },
      });
  }
}
