import { Module } from '@nestjs/common';
import { PabellonesController } from './pabellones.controller';
import { PabellonesService } from './pabellones.service';

@Module({
  controllers: [PabellonesController],
  providers: [PabellonesService],
  exports: [PabellonesService],
})
export class PabellonesModule {}
