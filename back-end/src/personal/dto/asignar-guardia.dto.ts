import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Turno } from '@prisma/client';

export class AsignarGuardiaDto {
  @IsString()
  @IsNotEmpty()
  pabellonId: string;

  @IsEnum(Turno)
  @IsOptional()
  turno?: Turno; // MANANA (por defecto), TARDE, NOCHE
}
