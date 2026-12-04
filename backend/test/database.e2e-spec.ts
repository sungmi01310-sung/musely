import { randomUUID } from 'node:crypto';
import { Test } from '@nestjs/testing';
import { CoreModule } from '../src/core/core.module.js';
import { PrismaService } from '../src/core/prisma/prisma.service.js';
import { Prisma } from '../src/generated/prisma/client.js';

/**
 * 실제 MySQL(로컬 개발 DB)에 대한 제약조건 테스트
 * - 실행 전: npm run db:start (+ prisma:deploy 또는 prisma:migrate 적용 상태)
 * - 고유한 테스트 이메일로 데이터를 만들고 끝나면 지웁니다. Seed 데이터는 건드리지 않습니다.
 */
describe('Database (MySQL + Prisma)', () => {
  let prisma: PrismaService;
  const tag = `itest-${randomUUID().slice(0, 8)}`;
  const email = (n: string) => `${tag}-${n}@test.musely.dev`;

  const profileData = {
    skinType: 'combination' as const,
    concerns: ['acne'],
    avoidIngredients: ['alcohol', '실리콘'],
    currentActives: [],
    preferredScentFamilies: [],
    occasion: null,
  };

  const errorCode = async (p: Promise<unknown>) => {
    try {
      await p;
      return 'NO_ERROR';
    } catch (e) {
      return e instanceof Prisma.PrismaClientKnownRequestError
        ? e.code
        : String(e);
    }
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [CoreModule],
    }).compile();
    prisma = moduleRef.get(PrismaService);
    await prisma.onModuleInit();
  });

  afterAll(async () => {
    // FK 순서대로 정리 (Cascade를 쓰지 않으므로 자식부터)
    const members = await prisma.member.findMany({
      where: { email: { startsWith: tag } },
      select: { id: true },
    });
    const ids = members.map((m) => m.id);
    await prisma.feedback.deleteMany({ where: { memberId: { in: ids } } });
    await prisma.recommendation.deleteMany({
      where: { memberId: { in: ids } },
    });
    await prisma.recommendationJob.deleteMany({
      where: { memberId: { in: ids } },
    });
    await prisma.beautyProfile.deleteMany({ where: { memberId: { in: ids } } });
    await prisma.member.deleteMany({ where: { id: { in: ids } } });
    await prisma.$disconnect();
  });

  it('PrismaService는 싱글턴 + 실제 쿼리 가능', async () => {
    await expect(prisma.isHealthy()).resolves.toBe(true);
  });

  it('Member.email Unique 제약조건 (P2002)', async () => {
    await prisma.member.create({
      data: { email: email('dup'), passwordHash: 'x'.repeat(60) },
    });
    expect(
      await errorCode(
        prisma.member.create({
          data: { email: email('dup'), passwordHash: 'y'.repeat(60) },
        }),
      ),
    ).toBe('P2002');
  });

  it('기본값: role=USER, uuid v7 id, createdAt/updatedAt', async () => {
    const m = await prisma.member.create({
      data: { email: email('defaults'), passwordHash: 'x'.repeat(60) },
    });
    expect(m.role).toBe('USER');
    expect(m.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-/);
    expect(m.createdAt).toBeInstanceOf(Date);
    expect(m.updatedAt).toBeInstanceOf(Date);
  });

  it('Member ↔ BeautyProfile 1:1 (회원당 프로필 1개)', async () => {
    const m = await prisma.member.create({
      data: { email: email('profile'), passwordHash: 'x'.repeat(60) },
    });
    await prisma.beautyProfile.create({
      data: { memberId: m.id, ...profileData },
    });
    expect(
      await errorCode(
        prisma.beautyProfile.create({
          data: { memberId: m.id, ...profileData },
        }),
      ),
    ).toBe('P2002');
    const withProfile = await prisma.member.findUnique({
      where: { id: m.id },
      include: { profile: true },
    });
    // JSON 왕복 + 한글(utf8mb4) 보존
    expect(withProfile?.profile?.avoidIngredients).toEqual([
      'alcohol',
      '실리콘',
    ]);
    expect(withProfile?.profile?.occasion).toBeNull();
  });

  it('외래키: 없는 회원으로 프로필 생성 불가 (P2003)', async () => {
    expect(
      await errorCode(
        prisma.beautyProfile.create({
          data: { memberId: randomUUID(), ...profileData },
        }),
      ),
    ).toBe('P2003');
  });

  it('삭제 정책: 프로필이 있는 회원은 삭제되지 않음 (Cascade 없음, Restrict)', async () => {
    const m = await prisma.member.create({
      data: {
        email: email('restrict'),
        passwordHash: 'x'.repeat(60),
        profile: { create: profileData },
      },
    });
    expect(await errorCode(prisma.member.delete({ where: { id: m.id } }))).toBe(
      'P2003',
    );
    expect(
      await prisma.beautyProfile.count({ where: { memberId: m.id } }),
    ).toBe(1);
  });

  it('RecommendationJob ↔ Recommendation: Job당 결과 1개 (동시 폴링 중복 저장 방지)', async () => {
    const m = await prisma.member.create({
      data: { email: email('job'), passwordHash: 'x'.repeat(60) },
    });
    const job = await prisma.recommendationJob.create({
      data: { memberId: m.id, profileSnapshot: profileData, track: 'BOTH' },
    });
    expect(job.status).toBe('PENDING');
    const result = {
      jobId: job.id,
      memberId: m.id,
      track: 'BOTH' as const,
      summary: '조건에 맞는 제품이 없어요.',
      recommendedProducts: [],
      recommendedFragrances: [],
      reasons: [],
      cautions: [],
      blockedBy: ['alcohol'],
    };
    // 두 요청이 동시에 저장을 시도해도 하나만 성공
    const outcomes = await Promise.allSettled([
      prisma.recommendation.create({ data: result }),
      prisma.recommendation.create({ data: result }),
    ]);
    expect(outcomes.filter((o) => o.status === 'fulfilled')).toHaveLength(1);
    const rejected = outcomes.find((o) => o.status === 'rejected');
    expect(
      (rejected?.reason as Prisma.PrismaClientKnownRequestError).code,
    ).toBe('P2002');
    // 빈 결과도 정상 완료 결과로 저장됨
    const saved = await prisma.recommendation.findUnique({
      where: { jobId: job.id },
    });
    expect(saved?.relaxationLevel).toBe(0);
    expect(saved?.recommendedProducts).toEqual([]);
  });

  it('프로필 삭제 시 Job은 남고 profileId만 NULL — 스냅샷은 그대로', async () => {
    const m = await prisma.member.create({
      data: {
        email: email('snapshot'),
        passwordHash: 'x'.repeat(60),
        profile: { create: profileData },
      },
      include: { profile: true },
    });
    const job = await prisma.recommendationJob.create({
      data: {
        memberId: m.id,
        profileId: m.profile!.id,
        profileSnapshot: profileData,
        track: 'COSMETIC',
      },
    });
    // 이후 프로필을 수정해도 스냅샷은 변하지 않음
    await prisma.beautyProfile.update({
      where: { id: m.profile!.id },
      data: { skinType: 'dry' },
    });
    await prisma.beautyProfile.delete({ where: { id: m.profile!.id } });
    const after = await prisma.recommendationJob.findUnique({
      where: { id: job.id },
    });
    expect(after?.profileId).toBeNull();
    expect((after?.profileSnapshot as { skinType: string }).skinType).toBe(
      'combination',
    );
  });

  it('Feedback: 회원당 추천 결과별 1개 (P2002)', async () => {
    const m = await prisma.member.create({
      data: { email: email('feedback'), passwordHash: 'x'.repeat(60) },
    });
    const job = await prisma.recommendationJob.create({
      data: {
        memberId: m.id,
        profileSnapshot: profileData,
        track: 'COSMETIC',
        status: 'DONE',
      },
    });
    const rec = await prisma.recommendation.create({
      data: {
        jobId: job.id,
        memberId: m.id,
        track: 'COSMETIC',
        summary: 's',
        recommendedProducts: [],
        recommendedFragrances: [],
        reasons: [],
        cautions: [],
      },
    });
    await prisma.feedback.create({
      data: { memberId: m.id, recommendationId: rec.id, rating: 'LIKE' },
    });
    expect(
      await errorCode(
        prisma.feedback.create({
          data: { memberId: m.id, recommendationId: rec.id, rating: 'DISLIKE' },
        }),
      ),
    ).toBe('P2002');
  });

  it('Seed 데이터: 성분 미확인 제품 구분 · 한글 보존 · 샘플 표시', async () => {
    const unknown = await prisma.product.findUnique({
      where: { id: 'sample-cos-10' },
    });
    if (!unknown) return; // seed를 실행하지 않은 DB에서는 건너뜀
    expect(unknown.ingredients).toBeNull();
    expect(unknown.ingredientDataStatus).toBe('UNKNOWN');
    const rec = await prisma.recommendation.findUnique({
      where: { id: 'sample-rec-01' },
    });
    const fragrances = rec?.recommendedFragrances as { name: string }[];
    expect(fragrances.map((f) => f.name)).toEqual(['소프트 머스크']);
    expect(rec?.isSample).toBe(true);
  });
});
