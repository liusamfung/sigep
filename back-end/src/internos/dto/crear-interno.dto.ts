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
  huellaImagen?: string; // Imagen de la huella dactilar (data URL base64)

  @IsString()
  @IsOptional()
  huellaHash?: string; // Hash perceptual (dHash) para comparación por similitud

  @IsString()
  @IsOptional()
  foto?: string; // Fotografía del rostro del interno (data URL base64)
}
