import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { hashPassword } from '../common/password.util';
import { CrearPersonalDto } from './dto/crear-personal.dto';
import { AsignarGuardiaDto } from './dto/asignar-guardia.dto';

/**
 * Personal de Seguridad — EP004 (RF04 registrar personal,
 * RF05 asignar guardias a pabellones).
 */
@Injectable()
export class PersonalService {
  constructor(private readonly prisma: PrismaService) {}

  listar() {
    return this.prisma.personal.findMany({
      omit: { passwordHash: true }, // Nunca exponer el hash
      include: { asignaciones: { include: { pabellon: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async obtener(id: string) {
    const persona = await this.prisma.personal.findUnique({
      where: { id },
      omit: { passwordHash: true },
      include: { asignaciones: { include: { pabellon: true } } },
    });
    if (!persona) throw new NotFoundException('Personal no encontrado.');
    return persona;
  }

  // RF04 — registrar personal de seguridad
  async crear(dto: CrearPersonalDto) {
    try {
      return await this.prisma.personal.create({
        data: {
          codigo: dto.codigo,
          nombre: dto.nombre,
          apellido: dto.apellido,
          cargo: dto.cargo,
          usuario: dto.usuario,
          passwordHash: hashPassword(dto.password),
        },
        omit: { passwordHash: true },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('El código o usuario ya está en uso.');
      }
      throw e;
    }
  }

  // RF05 — asignar guardia a pabellón (con turno)
  async asignar(personalId: string, dto: AsignarGuardiaDto) {
    await this.obtener(personalId);
    const pabellon = await this.prisma.pabellon.findUnique({
      where: { id: dto.pabellonId },
    });
    if (!pabellon) throw new NotFoundException('El pabellón indicado no existe.');

    try {
      return await this.prisma.asignacionGuardia.create({
        data: {
          personalId,
          pabellonId: dto.pabellonId,
          turno: dto.turno,
        },
        include: { pabellon: true },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException(
          'El guardia ya está asignado a ese pabellón en ese turno.',
        );
      }
      throw e;
    }
  }

  async quitarAsignacion(asignacionId: string) {
    try {
      await this.prisma.asignacionGuardia.delete({ where: { id: asignacionId } });
      return { eliminada: asignacionId };
    } catch {
      throw new NotFoundException('Asignación no encontrada.');
    }
  }
}
