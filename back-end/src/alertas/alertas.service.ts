import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CrearAlertaDto } from './dto/crear-alerta.dto';

/**
 * Alertas y notificaciones — EP002/EP003 (RF18 notificar al Jefe de Seguridad).
 */
@Injectable()
export class AlertasService {
  constructor(private readonly prisma: PrismaService) {}

  listar(soloActivas = false) {
    return this.prisma.alerta.findMany({
      where: soloActivas ? { leida: false } : undefined,
      include: { preso: true },
      orderBy: { fechaHora: 'desc' },
    });
  }

  crear(dto: CrearAlertaDto) {
    return this.prisma.alerta.create({ data: dto });
  }

  async marcarLeida(id: string) {
    try {
      return await this.prisma.alerta.update({
        where: { id },
        data: { leida: true },
      });
    } catch {
      throw new NotFoundException('Alerta no encontrada.');
    }
  }

  // "Marcar todo como leído" del panel de alertas
  async marcarTodasLeidas() {
    const resultado = await this.prisma.alerta.updateMany({
      where: { leida: false },
      data: { leida: true },
    });
    return { actualizadas: resultado.count };
  }
}
