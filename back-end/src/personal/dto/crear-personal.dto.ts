import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { RolPersonal } from '@prisma/client';

export class CrearPersonalDto {
  @IsString()
  @IsNotEmpty()
  codigo: string; // Código de empleado

  @IsString()
  @IsNotEmpty()
  nombre: string;

  @IsString()
  @IsNotEmpty()
  apellido: string;

  @IsEnum(RolPersonal)
  @IsOptional()
  cargo?: RolPersonal; // JEFE_SEGURIDAD, GUARDIA, SUPERVISOR, ...

  @IsString()
  @IsNotEmpty()
  usuario: string; // Credencial de acceso

  @IsString()
  @MinLength(4)
  password: string; // Se almacena hasheada, nunca en texto plano
}
