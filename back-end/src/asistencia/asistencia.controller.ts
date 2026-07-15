import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { AsistenciaService } from './asistencia.service';
import { RegistrarAsistenciaDto } from './dto/registrar-asistencia.dto';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { OPERACION_ASISTENCIA } from '../auth/roles.groups';

@Controller('asistencias')
export class AsistenciaController {
  constructor(private readonly asistenciaService: AsistenciaService) {}

  // Endpoint del dispositivo lector de huellas: público (el hardware no maneja sesión).
  @Public()
  @Post('marcar')
  @HttpCode(HttpStatus.CREATED)
  async marcarAsistencia(@Body() dto: RegistrarAsistenciaDto) {
    return await this.asistenciaService.registrarMarcacion(dto);
  }

  // RF12 — dispara el pase de lista: marca ausentes y genera alertas.
  @Roles(...OPERACION_ASISTENCIA)
  @Post('pase-de-lista')
  @HttpCode(HttpStatus.OK)
  async ejecutarPaseDeLista() {
    return await this.asistenciaService.ejecutarPaseDeLista();
  }
}
