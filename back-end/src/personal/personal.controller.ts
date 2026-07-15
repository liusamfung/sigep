import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
} from '@nestjs/common';
import { PersonalService } from './personal.service';
import { CrearPersonalDto } from './dto/crear-personal.dto';
import { AsignarGuardiaDto } from './dto/asignar-guardia.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { ADMIN_PERSONAL } from '../auth/roles.groups';

// Gestión de personal: solo Dirección / Jefe de Seguridad / TI.
@Roles(...ADMIN_PERSONAL)
@Controller('personal')
export class PersonalController {
  constructor(private readonly personal: PersonalService) {}

  @Get()
  listar() {
    return this.personal.listar();
  }

  @Get(':id')
  obtener(@Param('id') id: string) {
    return this.personal.obtener(id);
  }

  @Post()
  crear(@Body() dto: CrearPersonalDto) {
    return this.personal.crear(dto);
  }

  @Post(':id/asignar')
  asignar(@Param('id') id: string, @Body() dto: AsignarGuardiaDto) {
    return this.personal.asignar(id, dto);
  }

  @Delete('asignacion/:asignacionId')
  quitarAsignacion(@Param('asignacionId') asignacionId: string) {
    return this.personal.quitarAsignacion(asignacionId);
  }
}
