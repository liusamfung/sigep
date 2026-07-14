import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { PabellonesService } from './pabellones.service';
import { CrearPabellonDto } from './dto/crear-pabellon.dto';
import { CrearCeldaDto } from './dto/crear-celda.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { GESTION_INTERNOS } from '../auth/roles.groups';

@Controller()
export class PabellonesController {
  constructor(private readonly pabellones: PabellonesService) {}

  @Get('pabellones')
  listarPabellones() {
    return this.pabellones.listarPabellones();
  }

  @Get('celdas')
  listarCeldas() {
    return this.pabellones.listarCeldas();
  }

  @Roles(...GESTION_INTERNOS)
  @Post('pabellones')
  crearPabellon(@Body() dto: CrearPabellonDto) {
    return this.pabellones.crearPabellon(dto);
  }

  @Roles(...GESTION_INTERNOS)
  @Delete('pabellones/:id')
  eliminarPabellon(@Param('id') id: string) {
    return this.pabellones.eliminarPabellon(id);
  }

  @Roles(...GESTION_INTERNOS)
  @Post('celdas')
  crearCelda(@Body() dto: CrearCeldaDto) {
    return this.pabellones.crearCelda(dto);
  }

  @Roles(...GESTION_INTERNOS)
  @Delete('celdas/:id')
  eliminarCelda(@Param('id') id: string) {
    return this.pabellones.eliminarCelda(id);
  }
}
