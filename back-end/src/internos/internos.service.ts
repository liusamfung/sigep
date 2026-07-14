import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EstadoPreso, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CrearInternoDto } from './dto/crear-interno.dto';
import { ActualizarInternoDto } from './dto/actualizar-interno.dto';
import { RegistrarHuellaDto } from './dto/registrar-huella.dto';

/**
 * Gestión de Internos — EP001 (RF01–RF03, RF06–RF08) + búsqueda y expediente.
 */
@Injectable()
export class InternosService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly incluirUbicacion = {
    celda: { include: { pabellon: true } },
  };

  // Lista con filtro por estado y búsqueda por nombre / apellido / código.
  listar(estado?: string, q?: string) {
    const where: Prisma.PresoWhereInput = {};
    if (estado && (Object.values(EstadoPreso) as string[]).includes(estado)) {
      where.estado = estado as EstadoPreso;
    }
    const term = q?.trim();
    if (term) {
      where.OR = [
        { nombre: { contains: term, mode: 'insensitive' } },
        { apellido: { contains: term, mode: 'insensitive' } },
        { codigoUnico: { contains: term, mode: 'insensitive' } },
      ];
    }
    return this.prisma.preso.findMany({
      where,
      omit: { huellaTemplate: true }, // dato biométrico pesado, no se expone
      include: this.incluirUbicacion,
      orderBy: { createdAt: 'desc' },
    });
  }

  // Expediente completo: perfil + ubicación + historial de asistencias + alertas.
  async expediente(id: string) {
    const preso = await this.prisma.preso.findUnique({
      where: { id },
      omit: { huellaTemplate: true },
      include: {
        celda: { include: { pabellon: true } },
        asistencias: { orderBy: { fechaHora: 'desc' }, take: 40 },
        alertas: { orderBy: { fechaHora: 'desc' }, take: 20 },
      },
    });
    if (!preso) throw new NotFoundException('Interno no encontrado.');
    return preso;
  }

  // RF01 — registrar interno (con foto y biometría opcionales)
  async crear(dto: CrearInternoDto) {
    await this.validarCelda(dto.celdaId);
    try {
      return await this.prisma.preso.create({
        data: {
          codigoUnico: dto.codigoUnico,
          nombre: dto.nombre,
          apellido: dto.apellido,
          celdaId: dto.celdaId,
          huellaToken: dto.huellaToken ?? null,
          huellaTemplate: dto.huellaTemplate ?? null,
          foto: dto.foto ?? null,
        },
        omit: { huellaTemplate: true },
        include: this.incluirUbicacion,
      });
    } catch (e) {
      throw this.traducirError(e);
    }
  }

  // RF02 — actualizar interno
  async actualizar(id: string, dto: ActualizarInternoDto) {
    await this.buscar(id);
    if (dto.celdaId) await this.validarCelda(dto.celdaId);
    return this.prisma.preso.update({
      where: { id },
      data: {
        nombre: dto.nombre,
        apellido: dto.apellido,
        celdaId: dto.celdaId,
        foto: dto.foto,
      },
      omit: { huellaTemplate: true },
      include: this.incluirUbicacion,
    });
  }

  // RF03 — baja lógica
  async darDeBaja(id: string) {
    await this.buscar(id);
    return this.prisma.preso.update({
      where: { id },
      data: { estado: EstadoPreso.INACTIVO },
      omit: { huellaTemplate: true },
      include: this.incluirUbicacion,
    });
  }

  async reactivar(id: string) {
    await this.buscar(id);
    return this.prisma.preso.update({
      where: { id },
      data: { estado: EstadoPreso.ACTIVO },
      omit: { huellaTemplate: true },
      include: this.incluirUbicacion,
    });
  }

  // RF06/RF07 — asociar huella capturada
  async registrarHuella(id: string, dto: RegistrarHuellaDto) {
    await this.buscar(id);
    try {
      return await this.prisma.preso.update({
        where: { id },
        data: {
          huellaToken: dto.huellaToken,
          huellaTemplate: dto.huellaTemplate ?? null,
        },
        omit: { huellaTemplate: true },
        include: this.incluirUbicacion,
      });
    } catch (e) {
      throw this.traducirError(e);
    }
  }

  // Verificación de existencia (interna).
  private async buscar(id: string) {
    const preso = await this.prisma.preso.findUnique({ where: { id } });
    if (!preso) throw new NotFoundException('Interno no encontrado.');
    return preso;
  }

  private async validarCelda(celdaId: string) {
    const celda = await this.prisma.celda.findUnique({ where: { id: celdaId } });
    if (!celda) throw new BadRequestException('La celda indicada no existe.');
  }

  private traducirError(e: unknown): Error {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return new ConflictException(
        'Ya existe un interno con ese código único o token de huella.',
      );
    }
    return e as Error;
  }
}
