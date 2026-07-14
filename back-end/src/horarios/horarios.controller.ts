import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { HorariosService } from './horarios.service';
import { CrearHorarioDto } from './dto/crear-horario.dto';
import { ActualizarHorarioDto } from './dto/actualizar-horario.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { GESTION_HORARIOS } from '../auth/roles.groups';

@Controller('horarios')
export class HorariosController {
  constructor(private readonly horarios: HorariosService) {}

  // Consulta: cualquier usuario autenticado.
  @Get()
  listar() {
    return this.horarios.listar();
  }

  @Roles(...GESTION_HORARIOS)
  @Post()
  crear(@Body() dto: CrearHorarioDto) {
    return this.horarios.crear(dto);
  }

  @Roles(...GESTION_HORARIOS)
  @Patch(':id')
  actualizar(@Param('id') id: string, @Body() dto: ActualizarHorarioDto) {
    return this.horarios.actualizar(id, dto);
  }

  @Roles(...GESTION_HORARIOS)
  @Patch(':id/toggle')
  alternar(@Param('id') id: string) {
    return this.horarios.alternar(id);
  }

  @Roles(...GESTION_HORARIOS)
  @Delete(':id')
  eliminar(@Param('id') id: string) {
    return this.horarios.eliminar(id);
  }
}
