import { IsNotEmpty, IsString } from 'class-validator';

export class CrearPabellonDto {
  @IsString()
  @IsNotEmpty()
  nombre: string;
}
