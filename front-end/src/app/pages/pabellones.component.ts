import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { ToastService } from '../core/toast.service';
import { Pabellon } from '../core/models';

@Component({
  selector: 'app-pabellones',
  standalone: true,
  imports: [FormsModule],
  template: `
    <p class="text-slate-500 text-sm mb-5">Define la infraestructura física del penal. Cada interno se registra dentro de una celda.</p>

    <!-- Crear -->
    <div class="grid md:grid-cols-2 gap-4 mb-6">
      <div class="bg-white rounded-xl border border-slate-200 p-4">
        <h3 class="font-semibold text-slate-800 text-sm mb-3">Nuevo pabellón</h3>
        <div class="flex gap-2">
          <input [(ngModel)]="nuevoPabellon" placeholder="Ej: Pabellón A" class="flex-1 px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#4D8BF0]" />
          <button (click)="crearPabellon()" class="px-4 py-2 rounded-lg bg-[#4D8BF0] hover:bg-[#3B7AE0] text-white text-sm font-semibold">Agregar</button>
        </div>
      </div>
      <div class="bg-white rounded-xl border border-slate-200 p-4">
        <h3 class="font-semibold text-slate-800 text-sm mb-3">Nueva celda</h3>
        <div class="flex gap-2">
          <input [(ngModel)]="nuevaCelda" placeholder="Ej: A-101" class="w-32 px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#4D8BF0]" />
          <select [(ngModel)]="celdaPabellonId" class="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white outline-none focus:border-[#4D8BF0]">
            <option value="">Pabellón…</option>
            @for (p of pabellones(); track p.id) { <option [value]="p.id">{{ p.nombre }}</option> }
          </select>
          <button (click)="crearCelda()" class="px-4 py-2 rounded-lg bg-[#4D8BF0] hover:bg-[#3B7AE0] text-white text-sm font-semibold">Agregar</button>
        </div>
      </div>
    </div>

    <!-- Listado -->
    @if (pabellones().length) {
      <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        @for (p of pabellones(); track p.id) {
          <div class="bg-white rounded-xl border border-slate-200 p-4">
            <div class="flex items-center justify-between mb-3">
              <h3 class="font-bold text-slate-800">{{ p.nombre }}</h3>
              <button (click)="eliminarPabellon(p)" class="text-xs text-red-500 hover:text-red-600">Eliminar</button>
            </div>
            @if (p.celdas?.length) {
              <div class="space-y-1.5">
                @for (c of (p.celdas ?? []); track c.id) {
                  <div class="flex items-center justify-between text-sm bg-slate-50 rounded-lg px-3 py-2">
                    <span class="font-medium text-slate-700">{{ c.codigo }}</span>
                    <span class="flex items-center gap-2">
                      <span class="text-xs text-slate-400">{{ c._count?.presos || 0 }} internos</span>
                      <button (click)="eliminarCelda(c.id)" class="text-slate-400 hover:text-red-500">✕</button>
                    </span>
                  </div>
                }
              </div>
            } @else {
              <p class="text-xs text-slate-400 italic">Sin celdas todavía.</p>
            }
          </div>
        }
      </div>
    } @else {
      <div class="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400">
        Aún no hay pabellones. Crea el primero arriba.
      </div>
    }
  `,
})
export class PabellonesComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  pabellones = signal<Pabellon[]>([]);
  nuevoPabellon = '';
  nuevaCelda = '';
  celdaPabellonId = '';

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.api.pabellones().subscribe((p) => this.pabellones.set(p));
  }

  crearPabellon() {
    if (!this.nuevoPabellon.trim()) return;
    this.api.crearPabellon(this.nuevoPabellon.trim()).subscribe({
      next: () => {
        this.toast.exito('Pabellón creado.');
        this.nuevoPabellon = '';
        this.cargar();
      },
      error: (e) => this.toast.error(e?.error?.message || 'No se pudo crear.'),
    });
  }

  crearCelda() {
    if (!this.nuevaCelda.trim() || !this.celdaPabellonId) {
      this.toast.error('Indica código y pabellón de la celda.');
      return;
    }
    this.api.crearCelda(this.nuevaCelda.trim(), this.celdaPabellonId).subscribe({
      next: () => {
        this.toast.exito('Celda creada.');
        this.nuevaCelda = '';
        this.cargar();
      },
      error: (e) => this.toast.error(e?.error?.message || 'No se pudo crear.'),
    });
  }

  eliminarPabellon(p: Pabellon) {
    this.api.eliminarPabellon(p.id).subscribe({
      next: () => {
        this.toast.info('Pabellón eliminado.');
        this.cargar();
      },
      error: (e) => this.toast.error(e?.error?.message || 'No se pudo eliminar.'),
    });
  }

  eliminarCelda(id: string) {
    this.api.eliminarCelda(id).subscribe({
      next: () => {
        this.toast.info('Celda eliminada.');
        this.cargar();
      },
      error: (e) => this.toast.error(e?.error?.message || 'No se pudo eliminar.'),
    });
  }
}
