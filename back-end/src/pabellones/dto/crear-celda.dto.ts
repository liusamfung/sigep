import { IsNotEmpty, IsString } from 'class-validator';

export class CrearCeldaDto {
  @IsString()
  @IsNotEmpty()
  codigo: string; // Ej: "A-101"

  @IsString()
  @IsNotEmpty()
  pabellonId: string;
}
