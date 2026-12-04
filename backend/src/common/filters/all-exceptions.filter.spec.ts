import {
  ArgumentsHost,
  BadRequestException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

function run(exception: unknown) {
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  const req = {
    method: 'POST',
    originalUrl: '/api/auth/login?token=secret-token',
  };
  const host = {
    switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }),
  } as unknown as ArgumentsHost;
  new AllExceptionsFilter().catch(exception, host);
  return {
    status: res.status.mock.calls[0][0] as number,
    body: res.json.mock.calls[0][0],
  };
}

describe('AllExceptionsFilter', () => {
  it('HttpException은 상태 코드와 메시지를 그대로 유지한다', () => {
    const { status, body } = run(
      new NotFoundException('추천 결과를 찾을 수 없어요.'),
    );
    expect(status).toBe(404);
    expect(body).toMatchObject({
      statusCode: 404,
      error: 'Not Found',
      message: '추천 결과를 찾을 수 없어요.',
    });
  });

  it('쿼리스트링(토큰 등)은 path에 남기지 않는다', () => {
    expect(run(new NotFoundException()).body.path).toBe('/api/auth/login');
  });

  it('검증 오류는 메시지 배열 + VALIDATION_FAILED 코드', () => {
    const { body } = run(new BadRequestException(['email must be an email']));
    expect(body).toMatchObject({
      statusCode: 400,
      message: ['email must be an email'],
      code: 'VALIDATION_FAILED',
    });
  });

  it('예외에 실린 code를 전달한다', () => {
    const { status, body } = run(
      new ServiceUnavailableException({
        message: 'AI 서비스에 연결할 수 없어요.',
        code: 'AI_UNAVAILABLE',
      }),
    );
    expect(status).toBe(503);
    expect(body).toMatchObject({
      code: 'AI_UNAVAILABLE',
      message: 'AI 서비스에 연결할 수 없어요.',
    });
  });

  it('예상하지 못한 오류는 500 + 일반 문구만 (스택 · 내부 메시지 · 비밀 값 비노출)', () => {
    const { status, body } = run(
      new Error('DB password=hunter2 at Pool.connect'),
    );
    expect(status).toBe(500);
    const text = JSON.stringify(body);
    expect(text).not.toContain('hunter2');
    expect(text).not.toContain('Pool.connect');
    expect(body).not.toHaveProperty('stack');
    expect(body.error).toBe('Internal Server Error');
  });
});
