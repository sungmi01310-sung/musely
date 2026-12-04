import type {
  AiCreateJobRequest,
  AiJobAccepted,
  AiJobStatusResponse,
} from './ai.types.js';

/**
 * AiClient — AI 추천 서비스와 통신하는 "인터페이스"
 *
 * abstract class로 만든 이유: TypeScript interface는 실행 시점에 사라져서
 * NestJS DI 토큰으로 쓸 수 없습니다. abstract class는 남아 있으므로
 *   constructor(private readonly ai: AiClient) {}
 * 처럼 주입받고, 실제 구현(Mock · HTTP)은 AiModule에서 환경 변수로 골라 넣습니다.
 */
export abstract class AiClient {
  /** 'mock' | 'http' — 로그 · 문서 표시용 */
  abstract readonly kind: string;

  /** 추천 Job 생성 → AI 쪽 Job ID */
  abstract createJob(request: AiCreateJobRequest): Promise<AiJobAccepted>;

  /** AI Job 상태 조회 (프론트엔드 폴링 1회마다 1번 — Lazy Relay Polling) */
  abstract getJob(aiJobId: string): Promise<AiJobStatusResponse>;
}

/** AI 쪽에 해당 Job이 없을 때 (만료 · 재시작 등) — 호출한 쪽이 우리 Job을 FAILED로 처리 */
export class AiJobNotFoundError extends Error {
  constructor(readonly aiJobId: string) {
    super(`AI job not found: ${aiJobId}`);
    this.name = 'AiJobNotFoundError';
  }
}
