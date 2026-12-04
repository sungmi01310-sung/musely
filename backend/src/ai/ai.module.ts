import { Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AiClientKind,
  type EnvironmentVariables,
} from '../config/env.validation.js';
import { AiClient } from './ai.client.js';
import { HttpAiClient } from './http-ai.client.js';
import { MockAiClient } from './mock-ai.client.js';

/**
 * AiModule — AiClient 구현을 환경 변수로 선택해 제공
 *   AI_CLIENT=mock → MockAiClient (기본, AI 서버 없이 개발)
 *   AI_CLIENT=http → HttpAiClient(AI_SERVICE_URL, AI_SERVICE_TIMEOUT_MS)
 * 사용하는 쪽(RecommendationService)은 AiClient만 알면 되므로 교체 시 코드 변경이 없습니다.
 */
@Module({
  providers: [
    {
      provide: AiClient,
      inject: [ConfigService],
      useFactory: (
        config: ConfigService<EnvironmentVariables, true>,
      ): AiClient => {
        const kind = config.get('AI_CLIENT', { infer: true });
        const client =
          kind === AiClientKind.Http
            ? new HttpAiClient(
                config.get('AI_SERVICE_URL', { infer: true }) ?? '',
                config.get('AI_SERVICE_TIMEOUT_MS', { infer: true }),
              )
            : new MockAiClient();
        new Logger('AiModule').log(`AI client: ${client.kind}`);
        return client;
      },
    },
  ],
  exports: [AiClient],
})
export class AiModule {}
