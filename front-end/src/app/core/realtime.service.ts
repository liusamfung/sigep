import { Injectable, NgZone, inject, signal } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { environment } from './environment';

/** Canal de tiempo real (Socket.IO) con el gateway del backend. */
@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private zone = inject(NgZone);
  private socket?: Socket;

  readonly conectado = signal(false);
  readonly ultimaMarcacion = signal<any>(null);
  readonly ultimaAlerta = signal<any>(null);

  conectar(): void {
    if (this.socket) return;
    this.socket = io(environment.apiUrl, {
      transports: ['websocket'],
      autoConnect: true,
    });

    this.socket.on('connect', () =>
      this.zone.run(() => this.conectado.set(true)),
    );
    this.socket.on('disconnect', () =>
      this.zone.run(() => this.conectado.set(false)),
    );
    this.socket.on('asistencias-en-vivo', (data) =>
      this.zone.run(() => this.ultimaMarcacion.set(data)),
    );
    this.socket.on('alerta-nueva', (data) =>
      this.zone.run(() => this.ultimaAlerta.set(data)),
    );
  }
}
