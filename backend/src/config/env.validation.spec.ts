import {
  AiClientKind,
  corsOrigins,
  isSwaggerEnabled,
  NodeEnv,
  validateEnv,
} from './env.validation.js';

describe('validateEnv', () => {
  it('비어 있으면 개발용 기본값으로 시작할 수 있다', () => {
    const env = validateEnv({});
    expect(env.NODE_ENV).toBe(NodeEnv.Development);
    expect(env.PORT).toBe(10000);
    expect(env.FRONTEND_URL).toBe('http://localhost:3000');
    expect(env.AI_CLIENT).toBe(AiClientKind.Mock);
    expect(env.AI_SERVICE_TIMEOUT_MS).toBe(5000);
    expect(env.DATABASE_URL).toBeUndefined();
  });

  it('문자열 숫자를 숫자로 변환한다', () => {
    const env = validateEnv({
      PORT: '4000',
      REDIS_PORT: '6380',
      AI_SERVICE_TIMEOUT_MS: '8000',
    });
    expect(env.PORT).toBe(4000);
    expect(env.REDIS_PORT).toBe(6380);
    expect(env.AI_SERVICE_TIMEOUT_MS).toBe(8000);
  });

  it('잘못된 값이면 변수 이름과 함께 시작을 멈춘다', () => {
    expect(() => validateEnv({ PORT: 'abc' })).toThrow(/PORT/);
    expect(() => validateEnv({ NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });

  it('운영 환경에서는 DB · JWT 비밀 값이 필수다', () => {
    expect(() => validateEnv({ NODE_ENV: 'production' })).toThrow(
      /DATABASE_URL[\s\S]*JWT_ACCESS_SECRET[\s\S]*JWT_REFRESH_SECRET/,
    );
  });

  it('JWT 비밀 값은 32자 이상이어야 한다', () => {
    expect(() => validateEnv({ JWT_ACCESS_SECRET: 'short' })).toThrow(
      /JWT_ACCESS_SECRET/,
    );
    expect(() =>
      validateEnv({ JWT_ACCESS_SECRET: 'x'.repeat(32) }),
    ).not.toThrow();
  });

  it('오류 메시지에 비밀 값 자체를 노출하지 않는다', () => {
    try {
      validateEnv({ JWT_ACCESS_SECRET: 'my-secret-value' });
    } catch (e) {
      expect((e as Error).message).not.toContain('my-secret-value');
    }
  });

  it('AI_CLIENT=http 이면 AI_SERVICE_URL이 필요하다', () => {
    expect(() => validateEnv({ AI_CLIENT: 'http' })).toThrow(/AI_SERVICE_URL/);
    expect(
      validateEnv({
        AI_CLIENT: 'http',
        AI_SERVICE_URL: 'http://localhost:8000',
      }).AI_SERVICE_URL,
    ).toBe('http://localhost:8000');
  });

  it('빈 문자열은 설정하지 않은 것으로 본다 (.env의 "DATABASE_URL=")', () => {
    expect(
      validateEnv({ DATABASE_URL: '', SWAGGER_ENABLED: '' }).DATABASE_URL,
    ).toBeUndefined();
  });
});

describe('isSwaggerEnabled', () => {
  it('개발 환경은 기본 공개, 운영 환경은 기본 비공개', () => {
    expect(isSwaggerEnabled({ NODE_ENV: NodeEnv.Development })).toBe(true);
    expect(isSwaggerEnabled({ NODE_ENV: NodeEnv.Production })).toBe(false);
  });

  it('SWAGGER_ENABLED로 명시하면 그 값을 따른다', () => {
    expect(
      isSwaggerEnabled({ NODE_ENV: NodeEnv.Production, SWAGGER_ENABLED: true }),
    ).toBe(true);
    expect(
      isSwaggerEnabled({
        NODE_ENV: NodeEnv.Development,
        SWAGGER_ENABLED: false,
      }),
    ).toBe(false);
    expect(validateEnv({ SWAGGER_ENABLED: 'false' }).SWAGGER_ENABLED).toBe(
      false,
    );
  });
});

describe('corsOrigins', () => {
  it('쉼표로 구분된 여러 출처를 정리한다', () => {
    expect(corsOrigins('http://localhost:3000/, https://musely.app ')).toEqual([
      'http://localhost:3000',
      'https://musely.app',
    ]);
  });
});
