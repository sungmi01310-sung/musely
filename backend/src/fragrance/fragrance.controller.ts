import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Auth } from '../common/decorators/auth.decorator.js';
import { ApiErrorResponses } from '../common/decorators/api-error-responses.decorator.js';
import { MemberRole } from '../common/types/member-role.js';
import {
  CreateFragranceDto,
  FragranceListQueryDto,
  FragranceListResponseDto,
  FragranceResponseDto,
  UpdateFragranceDto,
} from './dto/fragrance.dto.js';
import { FragranceService } from './fragrance.service.js';

/** 조회는 누구나, 등록 · 수정 · 삭제는 관리자(ADMIN)만 */
@ApiTags('Fragrances')
@ApiErrorResponses(501)
@Controller('fragrances')
export class FragranceController {
  constructor(private readonly fragranceService: FragranceService) {}

  @Get()
  @ApiOperation({ summary: '향수 목록' })
  @ApiOkResponse({ type: FragranceListResponseDto })
  @ApiErrorResponses(400)
  list(@Query() query: FragranceListQueryDto) {
    return this.fragranceService.list(query);
  }

  @Get(':id')
  @ApiOperation({ summary: '향수 상세' })
  @ApiOkResponse({ type: FragranceResponseDto })
  @ApiErrorResponses(404)
  get(@Param('id') id: string) {
    return this.fragranceService.get(id);
  }

  @Post()
  @Auth(MemberRole.Admin)
  @ApiOperation({ summary: '향수 등록 (관리자)' })
  @ApiCreatedResponse({ type: FragranceResponseDto })
  @ApiErrorResponses(400)
  create(@Body() dto: CreateFragranceDto) {
    return this.fragranceService.create(dto);
  }

  @Patch(':id')
  @Auth(MemberRole.Admin)
  @ApiOperation({ summary: '향수 수정 (관리자)' })
  @ApiOkResponse({ type: FragranceResponseDto })
  @ApiErrorResponses(400, 404)
  update(@Param('id') id: string, @Body() dto: UpdateFragranceDto) {
    return this.fragranceService.update(id, dto);
  }

  @Delete(':id')
  @Auth(MemberRole.Admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '향수 삭제 (관리자)' })
  @ApiNoContentResponse({ description: '삭제 완료' })
  @ApiErrorResponses(404)
  remove(@Param('id') id: string) {
    return this.fragranceService.remove(id);
  }
}
