import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CrearHorarioDto } from './dto/crear-horario.dto';
import { ActualizarHorarioDto } from './dto/actualizar-horario.dto';

/**
 * Horarios de pase de lista — EP002 (RF10 configurar horarios).
 */
@Injectable()
export class HorariosService {
  constructor(private readonly prisma: PrismaService) {}

  listar() {
    return this.prisma.horario.findMany({ orderBy: { horaInicio: 'asc' } });
  }

  crear(dto: CrearHorarioDto) {
    return this.prisma.horario.create({ data: dto });
  }

  async actualizar(id: string, dto: ActualizarHorarioDto) {
    await this.obtener(id);
    return this.prisma.horario.update({ where: { id }, data: dto });
  }

  // Activar/desactivar un horario (toggle)
  async alternar(id: string) {
    const horario = await this.obtener(id);
    return this.prisma.horario.update({
      where: { id },
      data: { activo: !horario.activo },
    });
  }

  async eliminar(id: string) {
    await this.obtener(id);
    await this.prisma.horario.delete({ where: { id } });
    return { eliminado: id };
  }

  private async obtener(id: string) {
    const horario = await this.prisma.horario.findUnique({ where: { id } });
    if (!horario) throw new NotFoundException('Horario no encontrado.');
    return horario;
  }
}
