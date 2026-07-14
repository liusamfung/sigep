import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CrearInternoDto {
  @IsString()
  @IsNotEmpty()
  codigoUnico: string; // DNI / código interno (RF01)

  @IsString()
  @IsNotEmpty()
  nombre: string;

  @IsString()
  @IsNotEmpty()
  apellido: string;

  @IsString()
  @IsNotEmpty()
  celdaId: string;

  @IsString()
  @IsOptional()
  huellaToken?: string; // Opcional al alta; se puede asociar luego (RF07)

  @IsString()
  @IsOptional()
  huellaTemplate?: string; // Plantilla biométrica en base64 capturada por el lector

  @IsString()
  @IsOptional()
  foto?: string; // Fotografía del interno (data URL base64)
}
