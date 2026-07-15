import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { InternosService } from './internos.service';
import { CrearInternoDto } from './dto/crear-interno.dto';
import { ActualizarInternoDto } from './dto/actualizar-interno.dto';
import { RegistrarHuellaDto } from './dto/registrar-huella.dto';
import { IdentificarHuellaDto } from './dto/identificar-huella.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { GESTION_INTERNOS } from '../auth/roles.groups';

@Controller('internos')
export class InternosController {
  constructor(private readonly internos: InternosService) {}

  // Consulta con filtro por estado y buscador (?q=).
  @Get()
  listar(@Query('estado') estado?: string, @Query('q') q?: string) {
    return this.internos.listar(estado, q);
  }

  // Identificación por similitud (verificación de huella). Cualquier usuario autenticado.
  @Post('identificar')
  identificar(@Body() dto: IdentificarHuellaDto) {
    return this.internos.identificar(dto.huellaHash);
  }

  // Expediente completo del interno.
  @Get(':id')
  obtener(@Param('id') id: string) {
    return this.internos.expediente(id);
  }

  // Gestión: solo cargos con permiso.
  @Roles(...GESTION_INTERNOS)
  @Post()
  crear(@Body() dto: CrearInternoDto) {
    return this.internos.crear(dto);
  }

  @Roles(...GESTION_INTERNOS)
  @Patch(':id')
  actualizar(@Param('id') id: string, @Body() dto: ActualizarInternoDto) {
    return this.internos.actualizar(id, dto);
  }

  @Roles(...GESTION_INTERNOS)
  @Patch(':id/baja')
  darDeBaja(@Param('id') id: string) {
    return this.internos.darDeBaja(id);
  }

  @Roles(...GESTION_INTERNOS)
  @Patch(':id/reactivar')
  reactivar(@Param('id') id: string) {
    return this.internos.reactivar(id);
  }

  @Roles(...GESTION_INTERNOS)
  @Post(':id/huella')
  registrarHuella(@Param('id') id: string, @Body() dto: RegistrarHuellaDto) {
    return this.internos.registrarHuella(id, dto);
  }
}
