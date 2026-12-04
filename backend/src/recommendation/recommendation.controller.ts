import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Auth } from '../common/decorators/auth.decorator.js';
import { ApiErrorResponses } from '../common/decorators/api-error-responses.decorator.js';
import { CurrentMember } from '../common/decorators/current-member.decorator.js';
import type { AuthenticatedMember } from '../common/types/authenticated-member.js';
import {
  CreateRecommendationDto,
  CreateRecommendationResponseDto,
  RecommendationJobResponseDto,
  RecommendationListQueryDto,
  RecommendationListResponseDto,
  RecommendationResultDto,
} from './dto/recommendation.dto.js';
import { RecommendationService } from './recommendation.service.js';

@ApiTags('Recommendations')
@Auth()
@ApiErrorResponses(501)
@Controller('recommendations')
export class RecommendationController {
  constructor(private readonly recommendationService: RecommendationService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: '추천 요청 (비동기 Job 생성)',
    description:
      '202와 jobId를 바로 반환합니다. 결과는 GET /recommendations/jobs/{jobId}를 약 1초 간격으로 폴링하세요.',
  })
  @ApiAcceptedResponse({ type: CreateRecommendationResponseDto })
  @ApiErrorResponses(400, 429, 502, 503, 504)
  createJob(
    @CurrentMember() member: AuthenticatedMember,
    @Body() dto: CreateRecommendationDto,
  ) {
    return this.recommendationService.createJob(member, dto);
  }

  @Get('jobs/:jobId')
  @ApiOperation({
    summary: '추천 진행 상태',
    description:
      '요청 시점에 AI 서비스 상태를 1회 조회해 반영합니다(Lazy Relay Polling).',
  })
  @ApiOkResponse({ type: RecommendationJobResponseDto })
  @ApiErrorResponses(404, 502, 503, 504)
  getJob(
    @CurrentMember() member: AuthenticatedMember,
    @Param('jobId') jobId: string,
  ) {
    return this.recommendationService.getJob(member, jobId);
  }

  @Get()
  @ApiOperation({
    summary: '내 추천 히스토리',
    description: '저장된 결과만 조회합니다. 새 추천을 실행하지 않아요.',
  })
  @ApiOkResponse({ type: RecommendationListResponseDto })
  @ApiErrorResponses(400)
  list(
    @CurrentMember() member: AuthenticatedMember,
    @Query() query: RecommendationListQueryDto,
  ) {
    return this.recommendationService.list(member, query);
  }

  @Get(':id')
  @ApiOperation({ summary: '추천 결과 상세' })
  @ApiOkResponse({ type: RecommendationResultDto })
  @ApiErrorResponses(404)
  get(@CurrentMember() member: AuthenticatedMember, @Param('id') id: string) {
    return this.recommendationService.get(member, id);
  }
}
