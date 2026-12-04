import { Module } from '@nestjs/common';
import { CoreModule } from './core/core.module.js';
import { HealthModule } from './health/health.module.js';
import { AuthModule } from './auth/auth.module.js';
import { MemberModule } from './member/member.module.js';
import { ProfileModule } from './profile/profile.module.js';
import { ProductModule } from './product/product.module.js';
import { FragranceModule } from './fragrance/fragrance.module.js';
import { AiModule } from './ai/ai.module.js';
import { RecommendationModule } from './recommendation/recommendation.module.js';
import { FeedbackModule } from './feedback/feedback.module.js';

/** 루트 모듈 — CoreModule(공통 인프라) + 도메인 모듈 */
@Module({
  imports: [
    CoreModule,
    HealthModule,
    AuthModule,
    MemberModule,
    ProfileModule,
    ProductModule,
    FragranceModule,
    AiModule,
    RecommendationModule,
    FeedbackModule,
  ],
})
export class AppModule {}
