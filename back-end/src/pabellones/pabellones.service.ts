import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CrearPabellonDto } from './dto/crear-pabellon.dto';
import { CrearCeldaDto } from './dto/crear-celda.dto';

/**
 * Gestión de la infraestructura física: pabellones y celdas.
 * Necesaria para poder registrar internos (cada interno vive en una celda).
 */
@Injectable()
export class PabellonesService {
  constructor(private readonly prisma: PrismaService) {}

  listarPabellones() {
    return this.prisma.pabellon.findMany({
      include: {
        celdas: {
          orderBy: { codigo: 'asc' },
          include: { _count: { select: { presos: true } } },
        },
      },
      orderBy: { nombre: 'asc' },
    });
  }

  listarCeldas() {
    return this.prisma.celda.findMany({
      include: { pabellon: true, _count: { select: { presos: true } } },
      orderBy: { codigo: 'asc' },
    });
  }

  async crearPabellon(dto: CrearPabellonDto) {
    try {
      return await this.prisma.pabellon.create({ data: { nombre: dto.nombre } });
    } catch (e) {
      throw this.traducirUnico(e, 'Ya existe un pabellón con ese nombre.');
    }
  }

  async eliminarPabellon(id: string) {
    try {
      await this.prisma.pabellon.delete({ where: { id } });
      return { eliminado: id };
    } catch (e) {
      throw this.traducirEliminacion(
        e,
        'Pabellón no encontrado.',
        'No se puede eliminar: hay celdas con internos asignados.',
      );
    }
  }

  async crearCelda(dto: CrearCeldaDto) {
    const pabellon = await this.prisma.pabellon.findUnique({
      where: { id: dto.pabellonId },
    });
    if (!pabellon) throw new BadRequestException('El pabellón indicado no existe.');
    try {
      return await this.prisma.celda.create({
        data: { codigo: dto.codigo, pabellonId: dto.pabellonId },
        include: { pabellon: true },
      });
    } catch (e) {
      throw this.traducirUnico(e, 'Ya existe una celda con ese código.');
    }
  }

  async eliminarCelda(id: string) {
    try {
      await this.prisma.celda.delete({ where: { id } });
      return { eliminado: id };
    } catch (e) {
      throw this.traducirEliminacion(
        e,
        'Celda no encontrada.',
        'No se puede eliminar: la celda tiene internos asignados.',
      );
    }
  }

  private traducirUnico(e: unknown, msg: string): Error {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return new ConflictException(msg);
    }
    return e as Error;
  }

  private traducirEliminacion(
    e: unknown,
    msgNotFound: string,
    msgFk: string,
  ): Error {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === 'P2025') return new NotFoundException(msgNotFound);
      if (e.code === 'P2003') return new BadRequestException(msgFk);
    }
    return e as Error;
  }
}
