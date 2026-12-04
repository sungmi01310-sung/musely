import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

export const FEEDBACK_SENTIMENTS = ['LIKE', 'DISLIKE'] as const;
export const FEEDBACK_COMMENT_MAX = 500;

/**
 * POST /feedback — 프론트엔드 RecommendationFeedback(좋아요/아쉬워요 + 코멘트)과 동일
 * (이전 Spring 백엔드의 rating(Integer) 대신 의미가 분명한 sentiment 사용)
 */
export class CreateFeedbackDto {
  @ApiProperty({ example: 'rec_01JD7K2Q8R' })
  @IsString()
  @MinLength(1)
  recommendationId: string;

  @ApiProperty({ enum: FEEDBACK_SENTIMENTS, example: 'LIKE' })
  @IsIn(FEEDBACK_SENTIMENTS)
  sentiment: (typeof FEEDBACK_SENTIMENTS)[number];

  @ApiPropertyOptional({
    example: '향이 잔잔해서 좋아요',
    maxLength: FEEDBACK_COMMENT_MAX,
  })
  @ValidateIf((_, v) => v !== undefined)
  @IsString()
  @MaxLength(FEEDBACK_COMMENT_MAX)
  comment?: string;
}

export class FeedbackResponseDto {
  @ApiProperty({ example: 'fdb_01JD7K2Q8R' })
  id: string;

  @ApiProperty({ example: 'rec_01JD7K2Q8R' })
  recommendationId: string;

  @ApiProperty({ enum: FEEDBACK_SENTIMENTS, example: 'LIKE' })
  sentiment: string;

  @ApiProperty({
    example: '향이 잔잔해서 좋아요',
    nullable: true,
    type: String,
  })
  comment: string | null;

  @ApiProperty({ example: '2026-12-04T09:00:00.000Z' })
  createdAt: string;
}
