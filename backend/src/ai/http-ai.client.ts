import {
  BadGatewayException,
  GatewayTimeoutException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { AiClient, AiJobNotFoundError } from './ai.client.js';
import type {
  AiCreateJobRequest,
  AiJobAccepted,
  AiJobStatusResponse,
} from './ai.types.js';

const JOB_STATUSES = new Set(['PENDING', 'RUNNING', 'DONE', 'FAILED']);

/**
 * 실제 FastAPI(ai-core) 호출 — Node 내장 fetch 사용 (추가 HTTP 라이브러리 없음)
 *
 * 오류 → 프론트엔드에 보낼 HTTP 상태
 *   연결 실패(서버 꺼짐 · DNS)  → 503 Service Unavailable
 *   AI_SERVICE_TIMEOUT_MS 초과  → 504 Gateway Timeout
 *   5xx · 이상한 응답 · 422     → 502 Bad Gateway
 *   GET /jobs/{id} 404          → AiJobNotFoundError (서비스가 Job을 FAILED로 기록)
 * AI 서버의 원본 오류 메시지는 로그에만 남기고 응답에는 넣지 않습니다.
 */
export class HttpAiClient extends AiClient {
  readonly kind = 'http';
  private readonly logger = new Logger(HttpAiClient.name);
  private readonly baseUrl: string;

  constructor(
    baseUrl: string,
    private readonly timeoutMs: number,
  ) {
    super();
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async createJob(request: AiCreateJobRequest): Promise<AiJobAccepted> {
    const body = await this.request('POST', '/jobs', request);
    if (
      !isRecord(body) ||
      typeof body.jobId !== 'string' ||
      !JOB_STATUSES.has(body.status as string)
    ) {
      throw this.badResponse('POST /jobs');
    }
    return {
      jobId: body.jobId,
      status: body.status as AiJobAccepted['status'],
    };
  }

  async getJob(aiJobId: string): Promise<AiJobStatusResponse> {
    const body = await this.request(
      'GET',
      `/jobs/${encodeURIComponent(aiJobId)}`,
      undefined,
      aiJobId,
    );
    if (
      !isRecord(body) ||
      typeof body.jobId !== 'string' ||
      !JOB_STATUSES.has(body.status as string)
    ) {
      throw this.badResponse('GET /jobs/{id}');
    }
    // 선택 필드는 기본값으로 정규화
    return {
      jobId: body.jobId,
      status: body.status as AiJobStatusResponse['status'],
      steps: Array.isArray(body.steps)
        ? (body.steps as AiJobStatusResponse['steps'])
        : [],
      result: (body.result ?? null) as AiJobStatusResponse['result'],
      error: (body.error ?? null) as AiJobStatusResponse['error'],
      elapsedMs: typeof body.elapsedMs === 'number' ? body.elapsedMs : 0,
    };
  }

  private async request(
    method: 'GET' | 'POST',
    path: string,
    payload?: unknown,
    aiJobId?: string,
  ): Promise<unknown> {
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: {
          Accept: 'application/json',
          ...(payload ? { 'Content-Type': 'application/json' } : {}),
        },
        body: payload ? JSON.stringify(payload) : undefined,
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'TimeoutError') {
        this.logger.warn(
          `${method} ${path} timed out after ${this.timeoutMs}ms`,
        );
        throw new GatewayTimeoutException({
          message: 'AI 서비스 응답이 지연되고 있어요.',
          code: 'AI_TIMEOUT',
        });
      }
      this.logger.warn(
        `${method} ${path} unreachable: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new ServiceUnavailableException({
        message: 'AI 서비스에 연결할 수 없어요.',
        code: 'AI_UNAVAILABLE',
      });
    }

    if (res.status === 404 && aiJobId) throw new AiJobNotFoundError(aiJobId);
    if (!res.ok) {
      this.logger.warn(`${method} ${path} → HTTP ${res.status}`);
      throw this.badResponse(`${method} ${path}`);
    }
    try {
      return (await res.json()) as unknown;
    } catch {
      throw this.badResponse(`${method} ${path}`);
    }
  }

  private badResponse(where: string) {
    this.logger.warn(`Unexpected AI response at ${where}`);
    return new BadGatewayException({
      message: 'AI 서비스 응답을 처리하지 못했어요.',
      code: 'AI_BAD_RESPONSE',
    });
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}
