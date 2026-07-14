import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  texto: string;
  tipo: 'exito' | 'error' | 'info';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private _toasts = signal<Toast[]>([]);
  readonly toasts = this._toasts.asReadonly();
  private seq = 0;

  private mostrar(texto: string, tipo: Toast['tipo']) {
    const id = ++this.seq;
    this._toasts.update((t) => [...t, { id, texto, tipo }]);
    setTimeout(() => this.cerrar(id), 4200);
  }

  exito(texto: string) {
    this.mostrar(texto, 'exito');
  }
  error(texto: string) {
    this.mostrar(texto, 'error');
  }
  info(texto: string) {
    this.mostrar(texto, 'info');
  }
  cerrar(id: number) {
    this._toasts.update((t) => t.filter((x) => x.id !== id));
  }
}
