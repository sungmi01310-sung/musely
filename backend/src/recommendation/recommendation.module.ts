import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { ProfileModule } from '../profile/profile.module.js';
import { RecommendationController } from './recommendation.controller.js';
import { RecommendationService } from './recommendation.service.js';

@Module({
  imports: [AiModule, ProfileModule],
  controllers: [RecommendationController],
  providers: [RecommendationService],
})
export class RecommendationModule {}
