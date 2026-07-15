import { IsNotEmpty, IsString } from 'class-validator';

export class IdentificarHuellaDto {
  @IsString()
  @IsNotEmpty()
  huellaHash: string; // Hash perceptual (dHash) de la imagen a identificar
}
