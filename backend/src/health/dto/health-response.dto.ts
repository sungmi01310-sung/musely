import { ApiProperty } from '@nestjs/swagger';

export class HealthResponseDto {
  @ApiProperty({ example: 'ok', enum: ['ok'] })
  status: 'ok';

  @ApiProperty({ example: 'musely-backend' })
  service: string;
}

export class ReadinessChecksDto {
  @ApiProperty({
    enum: ['up', 'down'],
    example: 'up',
    description: 'NestJS 서버 프로세스',
  })
  server: 'up' | 'down';

  @ApiProperty({
    enum: ['up', 'down'],
    example: 'up',
    description: 'MySQL 연결 (SELECT 1)',
  })
  database: 'up' | 'down';

  @ApiProperty({
    enum: ['up', 'down'],
    example: 'up',
    description: 'Prisma 모델 쿼리 (migration 적용 · 클라이언트 정상)',
  })
  prisma: 'up' | 'down';
}

export class ReadinessResponseDto {
  @ApiProperty({ enum: ['ok', 'error'], example: 'ok' })
  status: 'ok' | 'error';

  @ApiProperty({ example: 'musely-backend' })
  service: string;

  @ApiProperty({ type: ReadinessChecksDto })
  checks: ReadinessChecksDto;
}
