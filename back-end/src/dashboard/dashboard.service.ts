import { Injectable } from '@nestjs/common';
import { EstadoPreso } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Dashboard de monitoreo en tiempo real — EP003 (RF15).
 * Consolida contadores para el tablero: internos, ubicación (dentro/fuera),
 * alertas activas, marcaciones del día y ocupación por pabellón.
 */
@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async resumen() {
    const ahora = new Date();
    const inicioDia = new Date(
      ahora.getFullYear(),
      ahora.getMonth(),
      ahora.getDate(),
      0,
      0,
      0,
    );
    const finDia = new Date(
      ahora.getFullYear(),
      ahora.getMonth(),
      ahora.getDate(),
      23,
      59,
      59,
    );

    const [activos, inactivos, alertasActivas, marcacionesHoy, conteosHoy, pabellones] =
      await Promise.all([
        this.prisma.preso.count({ where: { estado: EstadoPreso.ACTIVO } }),
        this.prisma.preso.count({ where: { estado: EstadoPreso.INACTIVO } }),
        this.prisma.alerta.count({ where: { leida: false } }),
        this.prisma.asistencia.count({
          where: { fechaHora: { gte: inicioDia, lte: finDia } },
        }),
        this.prisma.asistencia.groupBy({
          by: ['presoId'],
          where: { fechaHora: { gte: inicioDia, lte: finDia } },
          _count: { _all: true },
        }),
        this.prisma.pabellon.findMany({
          include: {
            celdas: {
              include: {
                presos: {
                  where: { estado: EstadoPreso.ACTIVO },
                  select: { id: true },
                },
              },
            },
          },
          orderBy: { nombre: 'asc' },
        }),
      ]);

    // Paridad impar de marcaciones hoy => el interno salió y no ha regresado (FUERA).
    const fuera = conteosHoy.filter((c) => c._count._all % 2 !== 0).length;
    const presentes = Math.max(activos - fuera, 0);

    const porPabellon = pabellones.map((p) => ({
      pabellon: p.nombre,
      internos: p.celdas.reduce((acc, celda) => acc + celda.presos.length, 0),
    }));

    return {
      internos: { activos, inactivos, total: activos + inactivos },
      ubicacion: { presentes, fuera },
      alertasActivas,
      marcacionesHoy,
      porPabellon,
      generadoEn: ahora,
    };
  }
}
