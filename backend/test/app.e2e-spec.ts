import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';

/** 실제 앱 설정(setupApp)을 그대로 적용한 HTTP 테스트 — DB 없이 실행 가능 */
describe('musely-backend (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    setupApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health → 200', () =>
    request(app.getHttpServer())
      .get('/api/health')
      .expect(200)
      .expect({ status: 'ok', service: 'musely-backend' }));

  it('GET /api/health/ready → MySQL · Prisma 준비 완료 (로컬 DB 실행 필요)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/health/ready')
      .expect(200);
    expect(res.body).toEqual({
      status: 'ok',
      service: 'musely-backend',
      checks: { server: 'up', database: 'up', prisma: 'up' },
    });
    // 연결 정보가 응답에 섞이지 않음
    expect(JSON.stringify(res.body)).not.toMatch(
      /mysql:|127\.0\.0\.1|password/i,
    );
  });

  it('전역 prefix: /health 는 404', () =>
    request(app.getHttpServer()).get('/health').expect(404));

  it('없는 경로 → 공통 오류 형태', async () => {
    const res = await request(app.getHttpServer()).get('/api/nope').expect(404);
    expect(res.body).toMatchObject({
      statusCode: 404,
      error: 'Not Found',
      path: '/api/nope',
    });
    expect(typeof res.body.timestamp).toBe('string');
  });

  it('ValidationPipe: 잘못된 본문 · 정의되지 않은 필드 → 400', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/signup')
      .send({
        email: 'not-email',
        password: '123',
        agreeTerms: false,
        isAdmin: true,
      })
      .expect(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
    expect(res.body.message).toEqual(
      expect.arrayContaining([
        'property isAdmin should not exist',
        'email must be an email',
        'agreeTerms must be true',
        'agreePrivacy must be true',
      ]),
    );
  });

  it('ValidationPipe: 쿼리 숫자 변환 · 범위 검사', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/products?limit=999')
      .expect(400);
    expect(res.body.message).toEqual(
      expect.arrayContaining(['limit must not be greater than 50']),
    );
  });

  it('뷰티 프로필: occasion은 null 허용, 생략은 불가', async () => {
    const profile = {
      skinType: 'combination',
      concerns: ['acne'],
      avoidIngredients: ['alcohol', '실리콘'],
      currentActives: [],
      preferredScentFamilies: [],
    };
    const missing = await request(app.getHttpServer())
      .post('/api/profiles')
      .send(profile)
      .expect(400);
    expect(missing.body.message).toEqual(
      expect.arrayContaining([expect.stringContaining('occasion')]),
    );
    await request(app.getHttpServer())
      .post('/api/profiles')
      .send({ ...profile, occasion: null })
      .expect(501);
  });

  it('DB가 필요한 기능은 성공처럼 응답하지 않고 501', async () => {
    const valid = {
      email: 'hello@musely.app',
      password: 'musely-1234',
      agreeTerms: true,
      agreePrivacy: true,
    };
    const res = await request(app.getHttpServer())
      .post('/api/auth/signup')
      .send(valid)
      .expect(501);
    expect(res.body.code).toBe('NOT_IMPLEMENTED');
    await request(app.getHttpServer())
      .post('/api/recommendations')
      .send({ track: 'both' })
      .expect(501);
    await request(app.getHttpServer())
      .get('/api/recommendations/jobs/job_1')
      .expect(501);
  });

  it('CORS: 프론트엔드 출처만 허용', async () => {
    const ok = await request(app.getHttpServer())
      .options('/api/health')
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'GET');
    expect(ok.headers['access-control-allow-origin']).toBe(
      'http://localhost:3000',
    );
    expect(ok.headers['access-control-allow-credentials']).toBe('true');
    const other = await request(app.getHttpServer())
      .options('/api/health')
      .set('Origin', 'https://evil.example')
      .set('Access-Control-Request-Method', 'GET');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('Swagger: /api/docs 화면과 JSON 문서', async () => {
    await request(app.getHttpServer())
      .get('/api/docs')
      .expect(200)
      .expect('Content-Type', /html/);
    const res = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);
    expect(res.body.components.securitySchemes['access-token']).toMatchObject({
      type: 'http',
      scheme: 'bearer',
    });
    expect(Object.keys(res.body.paths)).toEqual(
      expect.arrayContaining([
        '/api/health',
        '/api/auth/signup',
        '/api/members/me',
        '/api/profiles/me',
        '/api/products/{id}',
        '/api/fragrances/{id}',
        '/api/recommendations/jobs/{jobId}',
        '/api/feedback',
      ]),
    );
    // 관리자 API에는 Bearer 인증 표시
    expect(res.body.paths['/api/products'].post.security).toEqual([
      { 'access-token': [] },
    ]);
    expect(res.body.paths['/api/products'].get.security).toBeUndefined();
  });
});
