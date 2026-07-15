import { IsOptional, IsString } from 'class-validator';

export class ActualizarInternoDto {
  @IsString()
  @IsOptional()
  nombre?: string;

  @IsString()
  @IsOptional()
  apellido?: string;

  @IsString()
  @IsOptional()
  celdaId?: string;

  @IsString()
  @IsOptional()
  foto?: string; // Fotografía del interno (data URL base64)
}
