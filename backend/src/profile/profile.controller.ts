import { Body, Controller, Get, Post, Put } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Auth } from '../common/decorators/auth.decorator.js';
import { ApiErrorResponses } from '../common/decorators/api-error-responses.decorator.js';
import { CurrentMember } from '../common/decorators/current-member.decorator.js';
import type { AuthenticatedMember } from '../common/types/authenticated-member.js';
import {
  BeautyProfileDto,
  BeautyProfileResponseDto,
} from './dto/beauty-profile.dto.js';
import { ProfileService } from './profile.service.js';

@ApiTags('Profiles')
@Auth()
@ApiErrorResponses(501)
@Controller('profiles')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Post()
  @ApiOperation({
    summary: '뷰티 프로필 생성',
    description: '회원당 1개. 이미 있으면 409 — 수정은 PUT /profiles/me.',
  })
  @ApiCreatedResponse({ type: BeautyProfileResponseDto })
  @ApiErrorResponses(400, 409)
  create(
    @CurrentMember() member: AuthenticatedMember,
    @Body() dto: BeautyProfileDto,
  ) {
    return this.profileService.create(member, dto);
  }

  @Get('me')
  @ApiOperation({ summary: '내 뷰티 프로필 조회' })
  @ApiOkResponse({ type: BeautyProfileResponseDto })
  @ApiErrorResponses(404)
  getMine(@CurrentMember() member: AuthenticatedMember) {
    return this.profileService.getMine(member);
  }

  @Put('me')
  @ApiOperation({
    summary: '내 뷰티 프로필 수정',
    description: '전체 값을 교체합니다(PUT). 프로필이 없으면 404.',
  })
  @ApiOkResponse({ type: BeautyProfileResponseDto })
  @ApiErrorResponses(400, 404)
  replaceMine(
    @CurrentMember() member: AuthenticatedMember,
    @Body() dto: BeautyProfileDto,
  ) {
    return this.profileService.replaceMine(member, dto);
  }
}
