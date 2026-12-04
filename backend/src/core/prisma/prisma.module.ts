import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

/**
 * PrismaService를 제공하는 모듈 — CoreModule이 import · export 하므로
 * 도메인 모듈은 따로 import하지 않고 생성자 주입만 하면 됩니다.
 *   constructor(private readonly prisma: PrismaService) {}
 */
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
