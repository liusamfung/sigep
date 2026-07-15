import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from './environment';
import {
  Alerta,
  Celda,
  DashboardResumen,
  ExpedienteInterno,
  Horario,
  IdentificacionResultado,
  Interno,
  Pabellon,
  PersonalItem,
} from './models';

const API = environment.apiUrl;

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);

  // ── Dashboard ──
  dashboard() {
    return this.http.get<DashboardResumen>(`${API}/dashboard/resumen`);
  }

  // ── Internos ──
  internos(estado?: string, q?: string) {
    const params: string[] = [];
    if (estado) params.push(`estado=${encodeURIComponent(estado)}`);
    if (q && q.trim()) params.push(`q=${encodeURIComponent(q.trim())}`);
    const qs = params.length ? `?${params.join('&')}` : '';
    return this.http.get<Interno[]>(`${API}/internos${qs}`);
  }
  expediente(id: string) {
    return this.http.get<ExpedienteInterno>(`${API}/internos/${id}`);
  }
  // Identificación por similitud de huella.
  identificar(huellaHash: string) {
    return this.http.post<IdentificacionResultado>(`${API}/internos/identificar`, {
      huellaHash,
    });
  }
  crearInterno(dto: Record<string, unknown>) {
    return this.http.post<Interno>(`${API}/internos`, dto);
  }
  actualizarInterno(id: string, dto: Record<string, unknown>) {
    return this.http.patch<Interno>(`${API}/internos/${id}`, dto);
  }
  bajaInterno(id: string) {
    return this.http.patch<Interno>(`${API}/internos/${id}/baja`, {});
  }
  reactivarInterno(id: string) {
    return this.http.patch<Interno>(`${API}/internos/${id}/reactivar`, {});
  }
  registrarHuella(id: string, dto: Record<string, unknown>) {
    return this.http.post(`${API}/internos/${id}/huella`, dto);
  }

  // ── Pabellones y celdas ──
  pabellones() {
    return this.http.get<Pabellon[]>(`${API}/pabellones`);
  }
  celdas() {
    return this.http.get<Celda[]>(`${API}/celdas`);
  }
  crearPabellon(nombre: string) {
    return this.http.post<Pabellon>(`${API}/pabellones`, { nombre });
  }
  eliminarPabellon(id: string) {
    return this.http.delete(`${API}/pabellones/${id}`);
  }
  crearCelda(codigo: string, pabellonId: string) {
    return this.http.post<Celda>(`${API}/celdas`, { codigo, pabellonId });
  }
  eliminarCelda(id: string) {
    return this.http.delete(`${API}/celdas/${id}`);
  }

  // ── Personal ──
  personal() {
    return this.http.get<PersonalItem[]>(`${API}/personal`);
  }
  crearPersonal(dto: Record<string, unknown>) {
    return this.http.post<PersonalItem>(`${API}/personal`, dto);
  }
  asignarGuardia(id: string, dto: Record<string, unknown>) {
    return this.http.post(`${API}/personal/${id}/asignar`, dto);
  }
  quitarAsignacion(asignacionId: string) {
    return this.http.delete(`${API}/personal/asignacion/${asignacionId}`);
  }

  // ── Horarios ──
  horarios() {
    return this.http.get<Horario[]>(`${API}/horarios`);
  }
  crearHorario(dto: Record<string, unknown>) {
    return this.http.post<Horario>(`${API}/horarios`, dto);
  }
  toggleHorario(id: string) {
    return this.http.patch<Horario>(`${API}/horarios/${id}/toggle`, {});
  }
  eliminarHorario(id: string) {
    return this.http.delete(`${API}/horarios/${id}`);
  }

  // ── Alertas ──
  alertas(activas = false) {
    return this.http.get<Alerta[]>(`${API}/alertas${activas ? '?activas=true' : ''}`);
  }
  marcarAlertaLeida(id: string) {
    return this.http.patch(`${API}/alertas/${id}/leida`, {});
  }
  marcarTodasLeidas() {
    return this.http.patch<{ actualizadas: number }>(
      `${API}/alertas/marcar-todas-leidas`,
      {},
    );
  }

  // ── Asistencia ──
  paseDeLista() {
    return this.http.post<{
      totalActivos: number;
      presentes: number;
      ausentes: number;
      detalle: { interno: string; celda: string }[];
    }>(`${API}/asistencias/pase-de-lista`, {});
  }
}
