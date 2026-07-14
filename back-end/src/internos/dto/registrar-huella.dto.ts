import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class RegistrarHuellaDto {
  @IsString()
  @IsNotEmpty()
  huellaToken: string; // Token biométrico único a asociar al interno (RF06/RF07)

  @IsString()
  @IsOptional()
  huellaTemplate?: string; // Plantilla biométrica en base64 (datos del lector)
}
