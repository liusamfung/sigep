import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-[#0E1B2E] relative overflow-hidden px-4">
      <!-- Rejilla de fondo -->
      <div
        class="absolute inset-0 opacity-20"
        style="background-image:linear-gradient(#1C3454 1px,transparent 1px),linear-gradient(90deg,#1C3454 1px,transparent 1px);background-size:40px 40px"
      ></div>

      <div class="relative w-full max-w-md">
        <!-- Marca -->
        <div class="text-center mb-8">
          <div class="inline-flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl bg-[#4D8BF0] grid place-items-center text-white font-bold text-xl shadow-lg">S</div>
            <div class="text-left">
              <div class="text-white font-bold text-2xl tracking-tight leading-none">SIGEP</div>
              <div class="text-[#8298b5] text-xs mt-1">Control Biométrico Penitenciario</div>
            </div>
          </div>
        </div>

        <!-- Tarjeta -->
        <div class="bg-white rounded-2xl shadow-2xl p-8">
          <h1 class="text-xl font-bold text-slate-800 mb-1">Iniciar sesión</h1>
          <p class="text-sm text-slate-500 mb-6">Ingresa tus credenciales para continuar</p>

          <form (ngSubmit)="ingresar()">
            <label class="block text-sm font-medium text-slate-700 mb-1.5">Usuario</label>
            <input
              name="usuario"
              [(ngModel)]="usuario"
              autocomplete="username"
              autocapitalize="none"
              autocorrect="off"
              spellcheck="false"
              class="w-full px-3.5 py-2.5 mb-4 rounded-lg border border-slate-300 focus:border-[#4D8BF0] focus:ring-2 focus:ring-[#4D8BF0]/20 outline-none text-slate-800"
              placeholder="admin"
            />

            <label class="block text-sm font-medium text-slate-700 mb-1.5">Contraseña</label>
            <input
              name="password"
              type="password"
              [(ngModel)]="password"
              autocomplete="current-password"
              class="w-full px-3.5 py-2.5 mb-2 rounded-lg border border-slate-300 focus:border-[#4D8BF0] focus:ring-2 focus:ring-[#4D8BF0]/20 outline-none text-slate-800"
              placeholder="••••••••"
            />

            @if (error()) {
              <p class="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 my-3">{{ error() }}</p>
            }

            <button
              type="submit"
              [disabled]="cargando()"
              class="w-full mt-4 py-2.5 rounded-lg bg-[#4D8BF0] hover:bg-[#3B7AE0] disabled:opacity-60 text-white font-semibold transition shadow-sm"
            >
              {{ cargando() ? 'Ingresando…' : 'Ingresar al sistema' }}
            </button>
          </form>

          <div class="mt-6 pt-4 border-t border-slate-100 text-center">
            <p class="text-xs text-slate-400">Acceso inicial — usuario <b>admin</b> · contraseña <b>admin123</b></p>
          </div>
        </div>
        <p class="text-center text-[#5a7091] text-xs mt-6">Penal de Ancón · © 2026</p>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  usuario = '';
  password = '';
  cargando = signal(false);
  error = signal('');

  async ingresar() {
    // Recortar espacios accidentales (autocompletado, copiar/pegar).
    const usuario = this.usuario.trim();
    const password = this.password.trim();
    if (!usuario || !password) {
      this.error.set('Completa usuario y contraseña.');
      return;
    }
    this.cargando.set(true);
    this.error.set('');
    try {
      await this.auth.login(usuario, password);
      this.router.navigate(['/dashboard']);
    } catch (e: any) {
      this.error.set(e?.error?.message || 'No se pudo iniciar sesión. Verifica el backend.');
    } finally {
      this.cargando.set(false);
    }
  }
}
