import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { EstadoPersonal } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { verifyPassword } from '../common/password.util';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const persona = await this.prisma.personal.findUnique({
      where: { usuario: dto.usuario },
    });

    if (!persona || !verifyPassword(dto.password, persona.passwordHash)) {
      throw new UnauthorizedException('Usuario o contraseña incorrectos.');
    }
    if (persona.estado !== EstadoPersonal.ACTIVO) {
      throw new UnauthorizedException('Este usuario está inactivo.');
    }

    const payload = {
      sub: persona.id,
      usuario: persona.usuario,
      cargo: persona.cargo,
      nombre: persona.nombre,
      apellido: persona.apellido,
    };

    return {
      access_token: await this.jwt.signAsync(payload),
      usuario: {
        id: persona.id,
        usuario: persona.usuario,
        nombre: persona.nombre,
        apellido: persona.apellido,
        cargo: persona.cargo,
      },
    };
  }
}
