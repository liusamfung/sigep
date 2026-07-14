import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from './environment';
import { CapturaHuella } from './models';

/** Puente con el agente local del lector de huellas (agent-python en :5001). */
@Injectable({ providedIn: 'root' })
export class FingerprintService {
  private http = inject(HttpClient);
  private readonly agente = environment.agentUrl;

  /** Consulta el estado del lector. Devuelve null si el agente no está corriendo. */
  async estado(): Promise<{ conectado: boolean; lector: string; modo: string } | null> {
    try {
      return await firstValueFrom(this.http.get<any>(`${this.agente}/estado`));
    } catch {
      return null;
    }
  }

  /** Solicita al lector la captura de una huella (enrolamiento). */
  async capturar(): Promise<CapturaHuella> {
    return firstValueFrom(this.http.post<CapturaHuella>(`${this.agente}/capturar`, {}));
  }
}
