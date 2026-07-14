import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

const HORA_HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CrearHorarioDto {
  @IsString()
  @IsNotEmpty()
  nombre: string; // Ej: "Pase de lista matutino"

  @Matches(HORA_HHMM, { message: 'horaInicio debe tener formato HH:MM (00:00–23:59)' })
  horaInicio: string;

  @Matches(HORA_HHMM, { message: 'horaFin debe tener formato HH:MM (00:00–23:59)' })
  horaFin: string;

  @IsBoolean()
  @IsOptional()
  activo?: boolean;
}
