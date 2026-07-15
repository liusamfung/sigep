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
 *
 * La identidad biométrica se maneja así (sin lector físico):
 *   huellaToken  = SHA-256 de la imagen de huella → código único e irrepetible.
 *   huellaImagen = la imagen de la huella, para mostrarla en el expediente.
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
      omit: { huellaImagen: true }, // la imagen es pesada; no se envía en el listado
      include: this.incluirUbicacion,
      orderBy: { createdAt: 'desc' },
    });
  }

  // Expediente completo: perfil + huella + ubicación + historial + alertas.
  async expediente(id: string) {
    const preso = await this.prisma.preso.findUnique({
      where: { id },
      include: {
        celda: { include: { pabellon: true } },
        asistencias: { orderBy: { fechaHora: 'desc' }, take: 40 },
        alertas: { orderBy: { fechaHora: 'desc' }, take: 20 },
      },
    });
    if (!preso) throw new NotFoundException('Interno no encontrado.');
    return preso;
  }

  /**
   * Identificación por SIMILITUD (RF08): compara el hash perceptual recibido
   * contra el de los internos registrados y devuelve el más parecido si la
   * diferencia (distancia de Hamming) está por debajo del umbral.
   */
  async identificar(huellaHash: string) {
    const UMBRAL = 12; // de 64 bits: ≤12 se considera "misma/similar huella"
    const candidatos = await this.prisma.preso.findMany({
      where: { estado: EstadoPreso.ACTIVO, huellaHash: { not: null } },
      select: {
        id: true,
        nombre: true,
        apellido: true,
        codigoUnico: true,
        estado: true,
        foto: true,
        huellaHash: true,
        celda: { select: { codigo: true, pabellon: { select: { nombre: true } } } },
      },
    });

    let mejor: (typeof candidatos)[number] | null = null;
    let mejorDistancia = Number.POSITIVE_INFINITY;
    for (const c of candidatos) {
      const d = this.distanciaHamming(huellaHash, c.huellaHash as string);
      if (d < mejorDistancia) {
        mejorDistancia = d;
        mejor = c;
      }
    }

    if (mejor && mejorDistancia <= UMBRAL) {
      const { huellaHash: _omit, ...interno } = mejor;
      return {
        encontrado: true,
        distancia: mejorDistancia,
        similitud: Math.round((1 - mejorDistancia / 64) * 100),
        interno,
      };
    }
    return { encontrado: false, distancia: mejor ? mejorDistancia : null };
  }

  // Distancia de Hamming entre dos cadenas de bits ('0'/'1').
  private distanciaHamming(a: string, b: string): number {
    const n = Math.min(a.length, b.length);
    let d = Math.abs(a.length - b.length);
    for (let i = 0; i < n; i++) if (a[i] !== b[i]) d++;
    return d;
  }

  // RF01 — registrar interno (con foto y huella opcionales)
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
          huellaHash: dto.huellaHash ?? null,
          huellaImagen: dto.huellaImagen ?? null,
          foto: dto.foto ?? null,
        },
        omit: { huellaImagen: true },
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
      omit: { huellaImagen: true },
      include: this.incluirUbicacion,
    });
  }

  // RF03 — baja lógica
  async darDeBaja(id: string) {
    await this.buscar(id);
    return this.prisma.preso.update({
      where: { id },
      data: { estado: EstadoPreso.INACTIVO },
      omit: { huellaImagen: true },
      include: this.incluirUbicacion,
    });
  }

  async reactivar(id: string) {
    await this.buscar(id);
    return this.prisma.preso.update({
      where: { id },
      data: { estado: EstadoPreso.ACTIVO },
      omit: { huellaImagen: true },
      include: this.incluirUbicacion,
    });
  }

  // RF06/RF07 — asociar la huella (código + imagen) capturada
  async registrarHuella(id: string, dto: RegistrarHuellaDto) {
    await this.buscar(id);
    try {
      return await this.prisma.preso.update({
        where: { id },
        data: {
          huellaToken: dto.huellaToken,
          huellaHash: dto.huellaHash ?? null,
          huellaImagen: dto.huellaImagen ?? null,
        },
        omit: { huellaImagen: true },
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
        'Esa huella o ese código ya están registrados para otro interno.',
      );
    }
    return e as Error;
  }
}
