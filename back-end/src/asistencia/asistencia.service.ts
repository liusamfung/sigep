import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AsistenciaGateway } from './asistencia.gateway';
import { RegistrarAsistenciaDto } from './dto/registrar-asistencia.dto';
import {
  EstadoAsistencia,
  EstadoPreso,
  NivelAlerta,
  TipoAlerta,
  TipoMovimiento,
} from '@prisma/client';

@Injectable()
export class AsistenciaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly asistenciaGateway: AsistenciaGateway,
  ) {}

  // Rango [00:00, 23:59:59] del día actual (para el conteo diario).
  private rangoHoy() {
    const ahora = new Date();
    const inicioDia = new Date(
      ahora.getFullYear(),
      ahora.getMonth(),
      ahora.getDate(),
      0,
      0,
      0,
    );
    const finDia = new Date(
      ahora.getFullYear(),
      ahora.getMonth(),
      ahora.getDate(),
      23,
      59,
      59,
    );
    return { ahora, inicioDia, finDia };
  }

  // RF08/RF09/RF11 — validar huella y registrar la marcación biométrica.
  async registrarMarcacion(dto: RegistrarAsistenciaDto) {
    // 1. Validar existencia y estado del interno.
    const preso = await this.prisma.preso.findUnique({
      where: { huellaToken: dto.huellaToken },
      include: { celda: { include: { pabellon: true } } },
    });

    if (!preso) {
      throw new NotFoundException(
        'Identidad biométrica no registrada en el sistema.',
      );
    }

    if (preso.estado !== EstadoPreso.ACTIVO) {
      throw new BadRequestException(
        'El interno no se encuentra en estado ACTIVO.',
      );
    }

    // 2. Conteo de marcaciones de hoy para determinar la paridad (Entrada/Salida).
    const { ahora, inicioDia, finDia } = this.rangoHoy();
    const conteoAsistenciasHoy = await this.prisma.asistencia.count({
      where: {
        presoId: preso.id,
        fechaHora: { gte: inicioDia, lte: finDia },
      },
    });

    // Par (0, 2, 4...) => SALE de la celda. Impar (1, 3, 5...) => REGRESA (Entra).
    const esRegreso = conteoAsistenciasHoy % 2 !== 0;
    const tipoMovimiento = esRegreso
      ? TipoMovimiento.ENTRADA
      : TipoMovimiento.SALIDA;

    // 3. Persistir la marcación en la bitácora inmutable.
    const nuevaAsistencia = await this.prisma.asistencia.create({
      data: {
        presoId: preso.id,
        fechaHora: ahora,
        estado: EstadoAsistencia.PRESENTE,
        tipoMovimiento,
        lectorId: dto.lectorId,
      },
    });

    const payloadEvento = {
      asistenciaId: nuevaAsistencia.id,
      fechaHora: nuevaAsistencia.fechaHora,
      tipoMovimiento,
      lectorId: dto.lectorId,
      preso: {
        id: preso.id,
        codigoUnico: preso.codigoUnico,
        nombre: preso.nombre,
        apellido: preso.apellido,
        celda: preso.celda.codigo,
        pabellon: preso.celda.pabellon.nombre,
        pabellonId: preso.celda.pabellonId,
      },
    };

    // 4. Difundir por WebSockets hacia el dashboard de Angular.
    this.asistenciaGateway.emitirNuevaMarcacion(payloadEvento);
    this.asistenciaGateway.emitirCambioEstadoPabellon({
      pabellonId: preso.celda.pabellonId,
      presoId: preso.id,
      nuevoEstadoUbicacion: esRegreso ? 'DENTRO' : 'FUERA',
    });

    return {
      status: 'Procesado',
      movimiento: esRegreso ? 'ENTRADA_REGISTRADA' : 'SALIDA_REGISTRADA',
      timestamp: nuevaAsistencia.fechaHora,
    };
  }

  /**
   * RF12 — Pase de lista: marca como AUSENTE a los internos activos que no
   * registraron ninguna huella hoy y genera una alerta por cada ausencia (RF18).
   */
  async ejecutarPaseDeLista() {
    const { ahora, inicioDia, finDia } = this.rangoHoy();

    const activos = await this.prisma.preso.findMany({
      where: { estado: EstadoPreso.ACTIVO },
      include: { celda: { include: { pabellon: true } } },
    });

    // Presos que sí marcaron hoy (una sola consulta, sin N+1).
    const conteos = await this.prisma.asistencia.groupBy({
      by: ['presoId'],
      where: { fechaHora: { gte: inicioDia, lte: finDia } },
      _count: { _all: true },
    });
    const conMarcacion = new Set(conteos.map((c) => c.presoId));

    const ausentes = activos.filter((p) => !conMarcacion.has(p.id));

    const detalle: { presoId: string; interno: string; celda: string }[] = [];
    for (const preso of ausentes) {
      await this.prisma.asistencia.create({
        data: {
          presoId: preso.id,
          fechaHora: ahora,
          estado: EstadoAsistencia.AUSENTE,
        },
      });

      const alerta = await this.prisma.alerta.create({
        data: {
          tipo: TipoAlerta.AUSENCIA,
          nivel: NivelAlerta.CRITICA,
          mensaje: `Ausencia detectada en pase de lista: ${preso.nombre} ${preso.apellido} (celda ${preso.celda.codigo}).`,
          presoId: preso.id,
        },
      });
      this.asistenciaGateway.emitirAlerta(alerta);

      detalle.push({
        presoId: preso.id,
        interno: `${preso.nombre} ${preso.apellido}`,
        celda: preso.celda.codigo,
      });
    }

    return {
      totalActivos: activos.length,
      presentes: activos.length - ausentes.length,
      ausentes: ausentes.length,
      detalle,
      ejecutadoEn: ahora,
    };
  }
}
