import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '../common/decorators/auth.decorator.js';
import { ApiErrorResponses } from '../common/decorators/api-error-responses.decorator.js';
import { CurrentMember } from '../common/decorators/current-member.decorator.js';
import type { AuthenticatedMember } from '../common/types/authenticated-member.js';
import { CreateFeedbackDto, FeedbackResponseDto } from './dto/feedback.dto.js';
import { FeedbackService } from './feedback.service.js';

@ApiTags('Feedback')
@Auth()
@ApiErrorResponses(501)
@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Post()
  @ApiOperation({
    summary: '추천 피드백 작성',
    description: '내 추천 결과에만 작성할 수 있어요. 다시 보내면 갱신됩니다.',
  })
  @ApiCreatedResponse({ type: FeedbackResponseDto })
  @ApiErrorResponses(400, 404)
  create(
    @CurrentMember() member: AuthenticatedMember,
    @Body() dto: CreateFeedbackDto,
  ) {
    return this.feedbackService.create(member, dto);
  }
}
