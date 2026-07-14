import { Module } from '@nestjs/common';
import { InternosController } from './internos.controller';
import { InternosService } from './internos.service';

// PrismaService está disponible globalmente (PrismaModule es @Global).
@Module({
  controllers: [InternosController],
  providers: [InternosService],
  exports: [InternosService],
})
export class InternosModule {}
