import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { NivelAlerta, TipoAlerta } from '@prisma/client';

export class CrearAlertaDto {
  @IsEnum(TipoAlerta)
  @IsOptional()
  tipo?: TipoAlerta; // AUSENCIA (por defecto), FUGA, SISTEMA

  @IsEnum(NivelAlerta)
  @IsOptional()
  nivel?: NivelAlerta; // INFO, ADVERTENCIA (por defecto), CRITICA

  @IsString()
  @IsNotEmpty()
  mensaje: string;

  @IsString()
  @IsOptional()
  presoId?: string;
}
