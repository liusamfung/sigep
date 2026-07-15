import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { AlertasService } from './alertas.service';
import { CrearAlertaDto } from './dto/crear-alerta.dto';

@Controller('alertas')
export class AlertasController {
  constructor(private readonly alertas: AlertasService) {}

  @Get()
  listar(@Query('activas') activas?: string) {
    return this.alertas.listar(activas === 'true');
  }

  @Post()
  crear(@Body() dto: CrearAlertaDto) {
    return this.alertas.crear(dto);
  }

  @Patch('marcar-todas-leidas')
  marcarTodasLeidas() {
    return this.alertas.marcarTodasLeidas();
  }

  @Patch(':id/leida')
  marcarLeida(@Param('id') id: string) {
    return this.alertas.marcarLeida(id);
  }
}
