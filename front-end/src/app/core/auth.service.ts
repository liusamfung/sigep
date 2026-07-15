import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from './environment';
import { LoginResponse, RolPersonal, Usuario } from './models';

const TOKEN_KEY = 'sigep_token';
const USER_KEY = 'sigep_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);

  private _usuario = signal<Usuario | null>(this.leerUsuario());
  readonly usuario = this._usuario.asReadonly();
  readonly isLoggedIn = computed(() => this._usuario() !== null);

  private leerUsuario(): Usuario | null {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as Usuario) : null;
  }

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  async login(usuario: string, password: string): Promise<void> {
    const res = await firstValueFrom(
      this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, {
        usuario,
        password,
      }),
    );
    localStorage.setItem(TOKEN_KEY, res.access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.usuario));
    this._usuario.set(res.usuario);
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this._usuario.set(null);
  }

  /** True si el usuario actual tiene alguno de los cargos indicados (o si no se piden cargos). */
  tieneRol(...roles: RolPersonal[]): boolean {
    if (roles.length === 0) return true;
    const u = this._usuario();
    return u !== null && roles.includes(u.cargo);
  }
}
