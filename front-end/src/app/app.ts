import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastService } from './core/toast.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <router-outlet />

    <!-- Notificaciones (toasts) -->
    <div class="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 w-80 max-w-[calc(100vw-2.5rem)]">
      @for (t of toast.toasts(); track t.id) {
        <div
          class="flex items-start gap-3 rounded-xl px-4 py-3 shadow-lg text-sm font-medium bg-white border-l-4"
          [class.border-emerald-500]="t.tipo === 'exito'"
          [class.border-red-500]="t.tipo === 'error'"
          [class.border-sky-500]="t.tipo === 'info'"
        >
          <span
            class="mt-0.5 shrink-0"
            [class.text-emerald-600]="t.tipo === 'exito'"
            [class.text-red-600]="t.tipo === 'error'"
            [class.text-sky-600]="t.tipo === 'info'"
          >
            @if (t.tipo === 'exito') { ✓ } @else if (t.tipo === 'error') { ✕ } @else { ⓘ }
          </span>
          <span class="text-slate-700 flex-1">{{ t.texto }}</span>
          <button (click)="toast.cerrar(t.id)" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>
      }
    </div>
  `,
})
export class App {
  toast = inject(ToastService);
}
