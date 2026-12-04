import { Injectable } from '@nestjs/common';
import { notImplemented } from '../common/exceptions/not-implemented.js';
import type {
  CreateFragranceDto,
  FragranceListQueryDto,
  FragranceListResponseDto,
  FragranceResponseDto,
  UpdateFragranceDto,
} from './dto/fragrance.dto.js';

/** 향수 카탈로그 — STEP 07: Prisma Fragrance (노트 · 계열 배열은 JSON 컬럼) */
@Injectable()
export class FragranceService {
  list(_query: FragranceListQueryDto): Promise<FragranceListResponseDto> {
    notImplemented('STEP 07', '향수 목록');
  }

  get(_id: string): Promise<FragranceResponseDto> {
    notImplemented('STEP 07', '향수 상세');
  }

  create(_dto: CreateFragranceDto): Promise<FragranceResponseDto> {
    notImplemented('STEP 07', '향수 등록');
  }

  update(_id: string, _dto: UpdateFragranceDto): Promise<FragranceResponseDto> {
    notImplemented('STEP 07', '향수 수정');
  }

  remove(_id: string): Promise<void> {
    notImplemented('STEP 07', '향수 삭제');
  }
}
