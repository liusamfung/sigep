import { IsBoolean, IsOptional, IsString, Matches } from 'class-validator';

const HORA_HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export class ActualizarHorarioDto {
  @IsString()
  @IsOptional()
  nombre?: string;

  @Matches(HORA_HHMM, { message: 'horaInicio debe tener formato HH:MM' })
  @IsOptional()
  horaInicio?: string;

  @Matches(HORA_HHMM, { message: 'horaFin debe tener formato HH:MM' })
  @IsOptional()
  horaFin?: string;

  @IsBoolean()
  @IsOptional()
  activo?: boolean;
}
