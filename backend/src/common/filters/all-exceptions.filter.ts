import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { STATUS_CODES } from 'node:http';
import type { Request, Response } from 'express';
import type { ErrorResponseDto } from '../dto/error-response.dto.js';

/* ──────────────────────────────────────────────────────────────
   Global Exception Filter — 모든 오류를 같은 모양으로 응답
   { statusCode, error, message, code?, path, timestamp }

   보안 원칙
   - 예상하지 못한 오류(500)는 서버 로그에만 남기고, 응답에는 일반 문구만
   - 스택 트레이스 · 내부 오류 메시지 · 요청 본문(비밀번호 · 토큰)은 응답/로그에 넣지 않음
   - HttpException(400·401·404 …)은 먼저 처리 → 500으로 뭉개지지 않음
   ────────────────────────────────────────────────────────────── */

const GENERIC_500 = '서버에서 문제가 발생했어요. 잠시 후 다시 시도해 주세요.';

/** 응답 본문에 code를 싣고 싶을 때: throw new BadRequestException({ message, code }) */
type HttpExceptionBody = { message?: unknown; code?: unknown; error?: unknown };

function pickMessage(body: unknown, fallback: string): string | string[] {
  if (typeof body === 'string') return body;
  const message = (body as HttpExceptionBody | null)?.message;
  if (typeof message === 'string') return message;
  if (Array.isArray(message) && message.every((m) => typeof m === 'string'))
    return message;
  return fallback;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();
    // 쿼리스트링에 토큰이 실릴 수 있으므로 경로만 기록
    const path = (req.originalUrl ?? req.url ?? '').split('?')[0];

    let status: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = GENERIC_500;
    let code: string | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      message =
        status >= 500
          ? status === 500
            ? GENERIC_500
            : pickMessage(body, exception.message)
          : pickMessage(body, exception.message);
      const rawCode = (body as HttpExceptionBody | null)?.code;
      if (typeof rawCode === 'string') code = rawCode;
      if (
        status === Number(HttpStatus.BAD_REQUEST) &&
        Array.isArray(message) &&
        !code
      )
        code = 'VALIDATION_FAILED';
    } else {
      // 예상하지 못한 오류 — 원인은 서버 로그에만
      this.logger.error(
        `Unhandled ${req.method} ${path}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    if (status >= 500 && exception instanceof HttpException) {
      this.logger.warn(`${status} ${req.method} ${path}`);
    }

    const payload: ErrorResponseDto = {
      statusCode: status,
      error: STATUS_CODES[status] ?? 'Error',
      message,
      ...(code ? { code } : {}),
      path,
      timestamp: new Date().toISOString(),
    };
    res.status(status).json(payload);
  }
}
