/* ──────────────────────────────────────────────────────────────
   개발 · 테스트용 Seed — npm run db:seed (= prisma db seed)

   - ⚠️ 모든 제품 · 향수는 가상의 샘플입니다 (isSample = true, 성분표 SAMPLE).
     실제 브랜드 · 검증된 성분 데이터가 아닙니다.
   - 여러 번 실행해도 중복 생성되지 않습니다 (고정 ID · 이메일 기준 upsert).
     이미 있는 데이터는 덮어쓰지 않습니다 (update: {}).
   - NODE_ENV=production 에서는 실행을 거부합니다.
   - 테스트 계정 비밀번호는 bcrypt 해시로만 저장합니다.
   ────────────────────────────────────────────────────────────── */
import bcrypt from 'bcrypt';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient, type Prisma } from '../src/generated/prisma/client.js';

try {
  process.loadEnvFile('.env');
} catch {
  /* 환경 변수 직접 설정 */
}

if (process.env.NODE_ENV === 'production') {
  console.error(
    '✗ 운영 환경(NODE_ENV=production)에서는 테스트 Seed를 실행하지 않습니다.',
  );
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error(
    '✗ DATABASE_URL이 없습니다. npm run db:init 을 먼저 실행하세요.',
  );
  process.exit(1);
}

const url = new URL(process.env.DATABASE_URL);
const prisma = new PrismaClient({
  adapter: new PrismaMariaDb({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ''),
    connectionLimit: 2,
    allowPublicKeyRetrieval:
      url.hostname === '127.0.0.1' || url.hostname === 'localhost',
  }),
});

/** 개발용 테스트 계정 비밀번호 — SEED_MEMBER_PASSWORD로 바꿀 수 있음 */
const TEST_PASSWORD = process.env.SEED_MEMBER_PASSWORD ?? 'musely-test-1234';
const BCRYPT_ROUNDS = 10;

type Ingredient = { name: string; avoidCode?: string; activeCode?: string };
const ALCOHOL: Ingredient = { name: '변성알코올', avoidCode: 'alcohol' };
const PARFUM: Ingredient = { name: '향료', avoidCode: 'fragrance' };

/* ── 샘플 화장품 10개 (프론트엔드 Mock 카탈로그 기반 + 추가) ── */
type SampleProduct = {
  id: string;
  name: string;
  brand: string;
  category: string;
  /** null = 성분 정보 없음 (UNKNOWN) */
  ingredients: Ingredient[] | null;
  keyIngredients: string[];
  imageUrl: string;
  description: string;
};

const PRODUCTS: SampleProduct[] = [
  {
    id: 'sample-cos-01',
    name: '카밍 배리어 세럼',
    brand: 'Atelier Calme',
    category: 'serum',
    imageUrl: '/images/serum-marble.jpg',
    ingredients: [
      { name: '판테놀' },
      { name: '세라마이드 NP' },
      { name: '마데카소사이드' },
      { name: '글리세린' },
    ],
    keyIngredients: ['판테놀', '세라마이드 NP', '마데카소사이드'],
    description: '[샘플] 민감한 피부 장벽을 다독이는 세럼',
  },
  {
    id: 'sample-cos-02',
    name: '클래리파잉 BHA 토너',
    brand: 'Maison Lune',
    category: 'toner',
    imageUrl: '/images/dropper-shadow.jpg',
    ingredients: [
      { name: '살리실산(BHA)', activeCode: 'aha_bha' },
      { name: '나이아신아마이드', activeCode: 'niacinamide' },
      { name: '녹차추출물' },
      ALCOHOL,
    ],
    keyIngredients: ['살리실산(BHA)', '나이아신아마이드', '녹차추출물'],
    description: '[샘플] 모공 · 피지 고민용 토너',
  },
  {
    id: 'sample-cos-03',
    name: '레티날 나이트 크림',
    brand: 'Noir Botanique',
    category: 'cream',
    imageUrl: '/images/cream-texture.jpg',
    ingredients: [
      { name: '레티날', activeCode: 'retinol' },
      { name: '스쿠알란' },
      { name: '펩타이드' },
      PARFUM,
    ],
    keyIngredients: ['레티날', '스쿠알란', '펩타이드'],
    description: '[샘플] 탄력 고민용 나이트 크림',
  },
  {
    id: 'sample-cos-04',
    name: '그린 밸런싱 세럼',
    brand: 'Herbe & Sel',
    category: 'serum',
    imageUrl: '/images/serum-botanical.jpg',
    ingredients: [
      { name: '나이아신아마이드', activeCode: 'niacinamide' },
      { name: '병풀추출물' },
      { name: '히알루론산' },
      { name: '라벤더 오일', avoidCode: 'essential_oil' },
    ],
    keyIngredients: ['나이아신아마이드', '병풀추출물', '히알루론산'],
    description: '[샘플] 유수분 밸런스 세럼',
  },
  {
    id: 'sample-cos-05',
    name: '비타 C 브라이트닝 앰플',
    brand: 'Studio Pâle',
    category: 'ampoule',
    imageUrl: '/images/guasha-serum.jpg',
    ingredients: [
      { name: '아스코빅애씨드', activeCode: 'vitamin_c' },
      { name: '토코페롤' },
      { name: '페룰릭애씨드' },
      { name: '부틸렌글라이콜' },
    ],
    keyIngredients: ['아스코빅애씨드', '토코페롤', '페룰릭애씨드'],
    description: '[샘플] 톤 고민용 비타민 C 앰플',
  },
  {
    id: 'sample-cos-06',
    name: '세라마이드 리페어 밤',
    brand: 'Atelier Calme',
    category: 'balm',
    imageUrl: '/images/balm-light.jpg',
    ingredients: [
      { name: '세라마이드 NP' },
      { name: '시어버터' },
      { name: '콜레스테롤' },
      { name: '베타글루칸' },
    ],
    keyIngredients: ['세라마이드 NP', '시어버터', '베타글루칸'],
    description: '[샘플] 건조한 피부용 밤',
  },
  {
    id: 'sample-cos-07',
    name: '젠틀 PHA 엑스폴리에이팅 패드',
    brand: 'Maison Lune',
    category: 'pad',
    imageUrl: '/images/oil-drop.jpg',
    ingredients: [
      { name: '글루코노락톤(PHA)', activeCode: 'aha_bha' },
      { name: '판테놀' },
      { name: '메틸파라벤', avoidCode: 'paraben' },
    ],
    keyIngredients: ['글루코노락톤(PHA)', '판테놀'],
    description: '[샘플] 순한 각질 케어 패드',
  },
  {
    id: 'sample-cos-08',
    name: '모이스처 젤 클렌저',
    brand: 'Ondine',
    category: 'cleanser',
    imageUrl: '/images/ritual-hands.jpg',
    ingredients: [
      { name: '코코일글루타메이트' },
      { name: '글리세린' },
      { name: '알란토인' },
    ],
    keyIngredients: ['아미노산 세정 성분', '알란토인'],
    description: '[샘플] 약산성 젤 클렌저',
  },
  {
    id: 'sample-cos-09',
    name: '데일리 미네랄 선크림',
    brand: 'Studio Pâle',
    category: 'sunscreen',
    imageUrl: '/images/dropper-shadow.jpg',
    ingredients: [
      { name: '징크옥사이드' },
      { name: '티타늄디옥사이드' },
      { name: '병풀추출물' },
      PARFUM,
    ],
    keyIngredients: ['징크옥사이드', '병풀추출물'],
    description: '[샘플] 무기자차 선크림',
  },
  // 성분 정보가 없는 제품 — "기피 성분이 없음"이 아니라 "모름". 기피 성분이 있는 사용자에게는 추천하지 않음
  {
    id: 'sample-cos-10',
    name: '하이드라 워터 크림',
    brand: 'Herbe & Sel',
    category: 'gel_cream',
    imageUrl: '/images/cream-texture.jpg',
    ingredients: null,
    keyIngredients: ['히알루론산'],
    description: '[샘플] 성분 정보 미확인 예시 제품',
  },
];

/* ── 샘플 향수 10개 — notes(향의 분위기)와 ingredients(실제 구성 성분)는 별개 ── */
type SampleFragrance = {
  id: string;
  name: string;
  brand: string;
  scentFamilies: string[];
  concentration: string;
  notes: [string[], string[], string[]];
  occasions: string[];
  ingredients: Ingredient[] | null;
  imageUrl: string;
};

const FRAGRANCES: SampleFragrance[] = [
  {
    id: 'sample-fra-01',
    name: '우드 앤 리넨',
    brand: 'Maison Lune',
    scentFamilies: ['woody', 'musk'],
    concentration: '오 드 퍼퓸',
    notes: [
      ['베르가못', '카다멈'],
      ['아이리스', '시더우드'],
      ['샌달우드', '화이트 머스크'],
    ],
    occasions: ['daily', 'office'],
    ingredients: [ALCOHOL, PARFUM],
    imageUrl: '/images/fragrance-clear.jpg',
  },
  {
    id: 'sample-fra-02',
    name: '소프트 머스크',
    brand: 'Atelier Calme',
    scentFamilies: ['musk', 'floral'],
    concentration: '퍼퓸 오일 · 무알코올',
    notes: [
      ['페어'],
      ['화이트 머스크', '오리스'],
      ['앰브레트', '캐시미어 우드'],
    ],
    occasions: ['daily', 'date'],
    ingredients: [{ name: '호호바씨오일' }, PARFUM],
    imageUrl: '/images/oil-drop.jpg',
  },
  {
    id: 'sample-fra-03',
    name: '로즈 앰버',
    brand: 'Noir Botanique',
    scentFamilies: ['floral', 'spicy'],
    concentration: '오 드 퍼퓸',
    notes: [['핑크 페퍼'], ['로즈', '피오니'], ['앰버', '바닐라']],
    occasions: ['date', 'special'],
    ingredients: [ALCOHOL, PARFUM],
    imageUrl: '/images/fragrance-amber.jpg',
  },
  {
    id: 'sample-fra-04',
    name: '시 솔트 네롤리',
    brand: 'Ondine',
    scentFamilies: ['aquatic', 'citrus'],
    concentration: '오 드 코롱',
    notes: [['네롤리', '레몬'], ['씨 솔트', '로즈마리'], ['드리프트우드']],
    occasions: ['daily', 'office'],
    ingredients: [
      ALCOHOL,
      PARFUM,
      { name: '레몬 오일', avoidCode: 'essential_oil' },
    ],
    imageUrl: '/images/fragrance-clear.jpg',
  },
  {
    id: 'sample-fra-05',
    name: '피그 리프',
    brand: 'Herbe & Sel',
    scentFamilies: ['fruity', 'citrus'],
    concentration: '솔리드 퍼퓸 · 무알코올',
    notes: [['피그 리프', '만다린'], ['블랙커런트'], ['코코넛 밀크']],
    occasions: ['daily', 'date'],
    ingredients: [{ name: '밀랍' }, PARFUM],
    imageUrl: '/images/balm-light.jpg',
  },
  {
    id: 'sample-fra-06',
    name: '스파이스 티',
    brand: 'Studio Pâle',
    scentFamilies: ['spicy', 'woody'],
    concentration: '오 드 퍼퓸',
    notes: [
      ['카다멈', '핑크 페퍼'],
      ['블랙티', '시나몬'],
      ['통카빈', '베티버'],
    ],
    occasions: ['office', 'special'],
    ingredients: [ALCOHOL, PARFUM],
    imageUrl: '/images/candle-mood.jpg',
  },
  {
    id: 'sample-fra-07',
    name: '화이트 티 블룸',
    brand: 'Atelier Calme',
    scentFamilies: ['floral', 'musk'],
    concentration: '오 드 뚜왈렛',
    notes: [['화이트 티'], ['자스민', '은방울꽃'], ['머스크']],
    occasions: ['daily', 'office'],
    ingredients: [ALCOHOL, PARFUM],
    imageUrl: '/images/fragrance-amber.jpg',
  },
  {
    id: 'sample-fra-08',
    name: '시트러스 그로브',
    brand: 'Ondine',
    scentFamilies: ['citrus', 'aquatic'],
    concentration: '오 드 코롱',
    notes: [['자몽', '베르가못'], ['네롤리'], ['베티버']],
    occasions: ['daily'],
    ingredients: [ALCOHOL, PARFUM],
    imageUrl: '/images/fragrance-clear.jpg',
  },
  {
    id: 'sample-fra-09',
    name: '벨벳 피치',
    brand: 'Noir Botanique',
    scentFamilies: ['fruity', 'floral'],
    concentration: '오 드 퍼퓸',
    notes: [['피치'], ['오스만투스', '로즈'], ['샌달우드']],
    occasions: ['date', 'special'],
    ingredients: [ALCOHOL, PARFUM],
    imageUrl: '/images/candle-mood.jpg',
  },
  // 성분 정보 미확인 예시
  {
    id: 'sample-fra-10',
    name: '시더 앤 스모크',
    brand: 'Studio Pâle',
    scentFamilies: ['woody', 'spicy'],
    concentration: '오 드 퍼퓸',
    notes: [['블랙 페퍼'], ['시더우드'], ['인센스', '레더']],
    occasions: ['special'],
    ingredients: null,
    imageUrl: '/images/candle-mood.jpg',
  },
];

/** 기피 성분 하드 필터 — 성분 정보가 없으면(null) 확인할 수 없으므로 제외 */
function passesAvoidFilter(
  ingredients: Ingredient[] | null,
  avoid: string[],
): boolean {
  if (avoid.length === 0) return true;
  if (ingredients === null) return false;
  return !ingredients.some(
    (i) =>
      (i.avoidCode && avoid.includes(i.avoidCode)) ||
      avoid.some((a) =>
        i.name.replace(/\s/g, '').includes(a.replace(/\s/g, '')),
      ),
  );
}

const json = (v: unknown) => v as Prisma.InputJsonValue;

async function main() {
  console.log(
    `• 대상 DB: ${url.hostname}:${url.port || 3306}/${url.pathname.slice(1)}`,
  );
  const passwordHash = await bcrypt.hash(TEST_PASSWORD, BCRYPT_ROUNDS);

  // 1) 회원 — 이메일 기준 upsert (있으면 그대로 둠)
  const member = await prisma.member.upsert({
    where: { email: 'test@musely.dev' },
    update: {},
    create: {
      email: 'test@musely.dev',
      passwordHash,
      name: '테스트 사용자',
      role: 'USER',
    },
  });
  await prisma.member.upsert({
    where: { email: 'admin@musely.dev' },
    update: {},
    create: {
      email: 'admin@musely.dev',
      passwordHash,
      name: '관리자',
      role: 'ADMIN',
    },
  });

  // 2) 뷰티 프로필 — 회원당 1개
  const profileValues = {
    skinType: 'combination' as const,
    concerns: ['acne', 'redness', 'dryness'],
    avoidIngredients: ['alcohol', '실리콘'],
    currentActives: ['retinol', 'aha_bha'],
    preferredScentFamilies: ['woody', 'musk'],
    occasion: 'date' as const,
  };
  const profile = await prisma.beautyProfile.upsert({
    where: { memberId: member.id },
    update: {},
    create: {
      memberId: member.id,
      ...profileValues,
      concerns: json(profileValues.concerns),
      avoidIngredients: json(profileValues.avoidIngredients),
      currentActives: json(profileValues.currentActives),
      preferredScentFamilies: json(profileValues.preferredScentFamilies),
    },
  });

  // 3) 카탈로그
  for (const p of PRODUCTS) {
    await prisma.product.upsert({
      where: { id: p.id },
      update: {},
      create: {
        id: p.id,
        name: p.name,
        brand: p.brand,
        category: p.category,
        ingredients: p.ingredients === null ? undefined : json(p.ingredients),
        ingredientDataStatus: p.ingredients === null ? 'UNKNOWN' : 'SAMPLE',
        keyIngredients: json(p.keyIngredients),
        description: p.description,
        imageUrl: p.imageUrl,
        isSample: true,
      },
    });
  }
  for (const f of FRAGRANCES) {
    await prisma.fragrance.upsert({
      where: { id: f.id },
      update: {},
      create: {
        id: f.id,
        name: f.name,
        brand: f.brand,
        scentFamilies: json(f.scentFamilies),
        concentration: f.concentration,
        topNotes: json(f.notes[0]),
        heartNotes: json(f.notes[1]),
        baseNotes: json(f.notes[2]),
        occasions: json(f.occasions),
        ingredients: f.ingredients === null ? undefined : json(f.ingredients),
        ingredientDataStatus: f.ingredients === null ? 'UNKNOWN' : 'SAMPLE',
        description: '[샘플] 가상의 테스트 향수',
        imageUrl: f.imageUrl,
        isSample: true,
      },
    });
  }

  // 4) 추천 Job + 결과 (완료된 샘플) — 기피 성분 조건을 실제로 지켜서 구성
  const avoid = profileValues.avoidIngredients;
  const cosmetics = PRODUCTS.filter((p) =>
    passesAvoidFilter(p.ingredients, avoid),
  )
    .filter((p) =>
      ['sample-cos-01', 'sample-cos-06', 'sample-cos-05'].includes(p.id),
    )
    .map((p, i) => ({
      productId: p.id,
      brand: p.brand,
      name: p.name,
      category: p.category,
      imageUrl: p.imageUrl,
      keyIngredients: p.keyIngredients,
      reason: `[샘플] ${p.keyIngredients.slice(0, 2).join('·')} 중심으로 고른 제품이에요.`,
      reasonDetails: [
        '등록한 기피 성분(알코올·실리콘)이 샘플 성분표에서 확인되지 않았어요.',
      ],
      score: 90 - i * 4,
    }));
  const fragrances = FRAGRANCES.filter((f) =>
    passesAvoidFilter(f.ingredients, avoid),
  )
    .filter((f) =>
      f.scentFamilies.some((s) =>
        profileValues.preferredScentFamilies.includes(s),
      ),
    )
    .map((f) => ({
      fragranceId: f.id,
      brand: f.brand,
      name: f.name,
      family: f.scentFamilies[0],
      concentration: f.concentration,
      imageUrl: f.imageUrl,
      notes: { top: f.notes[0], heart: f.notes[1], base: f.notes[2] },
      reason: '[샘플] 선호한 향 계열이면서 무알코올 제형이에요.',
      score: 88,
    }));

  const job = await prisma.recommendationJob.upsert({
    where: { id: 'sample-job-01' },
    update: {},
    create: {
      id: 'sample-job-01',
      memberId: member.id,
      profileId: profile.id,
      profileSnapshot: json(profileValues),
      track: 'BOTH',
      status: 'DONE',
      aiJobId: 'sample-ai-job-01',
      completedAt: new Date(),
    },
  });
  const recommendation = await prisma.recommendation.upsert({
    where: { jobId: job.id },
    update: {},
    create: {
      id: 'sample-rec-01',
      jobId: job.id,
      memberId: member.id,
      track: 'BOTH',
      summary:
        '[샘플] 복합성 피부와 트러블·홍조·건조함 고민을 고려해 알코올·실리콘이 확인된 제품은 제외하고 골랐어요.',
      recommendedProducts: json(cosmetics),
      recommendedFragrances: json(fragrances),
      reasons: json([
        '기피 성분(알코올·실리콘)이 확인된 제품 제외',
        '성분 정보가 없는 제품 제외',
        '선호 향 계열(우디·머스크) 우선',
      ]),
      cautions: json([
        {
          id: 'current-aha_bha+retinol',
          pair: ['retinol', 'aha_bha'],
          pairLabels: ['레티놀', 'AHA/BHA'],
          title: '지금 함께 쓰고 있는 성분',
          message:
            '같은 날 함께 쓰면 자극이 느껴질 수 있어요. 번갈아 쓰는 방법을 고려해 보세요.',
          source: '일반적인 스킨케어 가이드 (샘플)',
        },
      ]),
      relaxationLevel: 0,
      isSample: true,
    },
  });

  // 5) 피드백 — 회원당 추천 결과별 1개
  await prisma.feedback.upsert({
    where: {
      memberId_recommendationId: {
        memberId: member.id,
        recommendationId: recommendation.id,
      },
    },
    update: {},
    create: {
      memberId: member.id,
      recommendationId: recommendation.id,
      rating: 'LIKE',
      comment: '[샘플] 향이 잔잔해서 좋아요',
    },
  });

  const counts = {
    members: await prisma.member.count(),
    beautyProfiles: await prisma.beautyProfile.count(),
    products: await prisma.product.count(),
    fragrances: await prisma.fragrance.count(),
    recommendationJobs: await prisma.recommendationJob.count(),
    recommendations: await prisma.recommendation.count(),
    feedbacks: await prisma.feedback.count(),
  };
  console.log('✓ Seed 완료', counts);
  console.log(
    `  추천 결과: 화장품 ${cosmetics.length}개 · 향수 ${fragrances.length}개 (기피 성분 · 성분 미확인 제품 제외)`,
  );
  console.log(
    '  테스트 계정: test@musely.dev / admin@musely.dev (비밀번호는 docs/DATABASE_SCHEMA.md 참고)',
  );
}

main()
  .catch((error: unknown) => {
    console.error(
      '✗ Seed 실패:',
      error instanceof Error ? error.message : error,
    );
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
