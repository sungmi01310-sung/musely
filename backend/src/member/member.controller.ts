import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
} from '@nestjs/common';
import {
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Auth } from '../common/decorators/auth.decorator.js';
import { ApiErrorResponses } from '../common/decorators/api-error-responses.decorator.js';
import { CurrentMember } from '../common/decorators/current-member.decorator.js';
import type { AuthenticatedMember } from '../common/types/authenticated-member.js';
import {
  ChangePasswordDto,
  MemberResponseDto,
  UpdateMemberDto,
} from './dto/member.dto.js';
import { MemberService } from './member.service.js';

/** 내 계정 — 경로에 회원 ID를 받지 않고 토큰의 회원으로만 처리 (/members/me) */
@ApiTags('Members')
@Auth()
@ApiErrorResponses(501)
@Controller('members/me')
export class MemberController {
  constructor(private readonly memberService: MemberService) {}

  @Get()
  @ApiOperation({ summary: '내 정보 조회' })
  @ApiOkResponse({ type: MemberResponseDto })
  getMe(@CurrentMember() member: AuthenticatedMember) {
    return this.memberService.getMe(member);
  }

  @Patch()
  @ApiOperation({
    summary: '내 정보 수정',
    description: '이름(닉네임)만 수정할 수 있어요. 이메일은 읽기 전용.',
  })
  @ApiOkResponse({ type: MemberResponseDto })
  @ApiErrorResponses(400)
  updateMe(
    @CurrentMember() member: AuthenticatedMember,
    @Body() dto: UpdateMemberDto,
  ) {
    return this.memberService.updateMe(member, dto);
  }

  @Patch('password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: '비밀번호 변경',
    description:
      '현재 비밀번호를 확인한 뒤 변경하고, 다른 기기의 Refresh Token은 폐기합니다.',
  })
  @ApiNoContentResponse({ description: '변경 완료' })
  @ApiErrorResponses(400)
  changePassword(
    @CurrentMember() member: AuthenticatedMember,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.memberService.changePassword(member, dto);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: '회원 탈퇴',
    description: '프로필 · 추천 기록 · 피드백을 함께 삭제합니다.',
  })
  @ApiNoContentResponse({ description: '탈퇴 완료' })
  deleteMe(@CurrentMember() member: AuthenticatedMember) {
    return this.memberService.deleteMe(member);
  }
}
