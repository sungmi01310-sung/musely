import { Module } from '@nestjs/common';
import { FragranceController } from './fragrance.controller.js';
import { FragranceService } from './fragrance.service.js';

@Module({
  controllers: [FragranceController],
  providers: [FragranceService],
  exports: [FragranceService],
})
export class FragranceModule {}
