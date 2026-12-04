import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { BEARER_AUTH_NAME } from './common/decorators/auth.decorator.js';
import {
  corsOrigins,
  type EnvironmentVariables,
  isSwaggerEnabled,
} from './config/env.validation.js';

export const API_PREFIX = 'api';
export const SWAGGER_PATH = `${API_PREFIX}/docs`;

/**
 * 앱 공통 설정 — main.ts와 e2e 테스트가 같은 설정을 쓰도록 한 곳에 모음
 * 요청 처리 순서: CORS → (Guard) → ValidationPipe → Controller → (오류 시) ExceptionFilter
 */
export function setupApp(app: INestApplication): { swagger: boolean } {
  const config = app.get(ConfigService<EnvironmentVariables, true>);

  // 1) 모든 API 앞에 /api (예: /api/health)
  app.setGlobalPrefix(API_PREFIX);

  // 2) CORS — 프론트엔드 주소만 허용, 쿠키(Refresh Token) 전송 허용
  app.enableCors({
    origin: corsOrigins(config.get('FRONTEND_URL', { infer: true })),
    credentials: true,
  });

  // 3) DTO 검증 — 정의되지 않은 필드는 거절, 문자열 → 숫자 등 변환
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // 4) 오류 응답 형태 통일 + 민감 정보 차단
  app.useGlobalFilters(new AllExceptionsFilter());

  // 5) Swagger — 운영 환경에서는 SWAGGER_ENABLED=true 일 때만 공개
  const swagger = isSwaggerEnabled({
    NODE_ENV: config.get('NODE_ENV', { infer: true }),
    SWAGGER_ENABLED: config.get('SWAGGER_ENABLED', { infer: true }),
  });
  if (swagger) {
    const document = new DocumentBuilder()
      .setTitle('musely API')
      .setDescription(
        'AI 맞춤 화장품 · 향수 추천 플랫폼 musely의 REST API.\n\n' +
          '- 501 응답은 "아직 구현되지 않음"을 뜻합니다 (STEP 07 이후 구현).\n' +
          '- 회원 개인 데이터는 Access Token(Bearer)으로 본인을 식별합니다.',
      )
      .setVersion('0.1.0')
      .addBearerAuth(
        { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        BEARER_AUTH_NAME,
      )
      .addTag('Health', '서버 상태')
      .addTag('Auth', '회원가입 · 로그인 · 토큰')
      .addTag('Members', '내 계정')
      .addTag('Profiles', '뷰티 프로필')
      .addTag('Products', '화장품 (등록 · 수정 · 삭제는 관리자)')
      .addTag('Fragrances', '향수 (등록 · 수정 · 삭제는 관리자)')
      .addTag('Recommendations', 'AI 추천 Job · 결과 · 히스토리')
      .addTag('Feedback', '추천 피드백')
      .build();
    SwaggerModule.setup(
      SWAGGER_PATH,
      app,
      () => SwaggerModule.createDocument(app, document),
      {
        jsonDocumentUrl: `${SWAGGER_PATH}-json`,
        swaggerOptions: { persistAuthorization: true },
      },
    );
  }
  return { swagger };
}
