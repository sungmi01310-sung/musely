import { Injectable } from '@nestjs/common';
import { notImplemented } from '../common/exceptions/not-implemented.js';
import type {
  CreateProductDto,
  ProductListQueryDto,
  ProductListResponseDto,
  ProductResponseDto,
  UpdateProductDto,
} from './dto/product.dto.js';

/** 화장품 카탈로그 — STEP 07: Prisma Product (+ 성분은 JSON 또는 ProductIngredient 테이블) */
@Injectable()
export class ProductService {
  list(_query: ProductListQueryDto): Promise<ProductListResponseDto> {
    notImplemented('STEP 07', '화장품 목록');
  }

  get(_id: string): Promise<ProductResponseDto> {
    notImplemented('STEP 07', '화장품 상세');
  }

  create(_dto: CreateProductDto): Promise<ProductResponseDto> {
    notImplemented('STEP 07', '화장품 등록');
  }

  update(_id: string, _dto: UpdateProductDto): Promise<ProductResponseDto> {
    notImplemented('STEP 07', '화장품 수정');
  }

  remove(_id: string): Promise<void> {
    notImplemented('STEP 07', '화장품 삭제');
  }
}
