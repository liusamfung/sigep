import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { AsistenciaModule } from './asistencia/asistencia.module';
import { InternosModule } from './internos/internos.module';
import { PersonalModule } from './personal/personal.module';
import { HorariosModule } from './horarios/horarios.module';
import { AlertasModule } from './alertas/alertas.module';
import { PabellonesModule } from './pabellones/pabellones.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    AsistenciaModule,
    InternosModule,
    PersonalModule,
    HorariosModule,
    AlertasModule,
    PabellonesModule,
    DashboardModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
