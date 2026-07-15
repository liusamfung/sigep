import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class RegistrarHuellaDto {
  @IsString()
  @IsNotEmpty()
  huellaToken: string; // Token biométrico único a asociar al interno (RF06/RF07)

  @IsString()
  @IsOptional()
  huellaImagen?: string; // Imagen de la huella dactilar (data URL base64)

  @IsString()
  @IsOptional()
  huellaHash?: string; // Hash perceptual (dHash) para comparación por similitud
}
