import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';
import { AVOID_PRESETS, CURRENT_ACTIVES } from '../../common/types/beauty.js';

export const PRODUCT_CATEGORIES = [
  'toner',
  'serum',
  'ampoule',
  'cream',
  'gel_cream',
  'balm',
  'pad',
  'cleanser',
  'sunscreen',
] as const;

/** prisma IngredientDataStatus 와 동일 */
export const INGREDIENT_DATA_STATUSES = [
  'UNKNOWN',
  'SAMPLE',
  'VERIFIED',
] as const;

/** 절대 URL 또는 프론트엔드 정적 경로(/images/...) */
export const IMAGE_URL_PATTERN = /^(https?:\/\/\S+|\/\S+)$/;

/**
 * 성분 한 줄 — 이름 + 기피/액티브 코드 연결
 * 코드가 있어야 "기피 성분 하드 필터"와 "성분 조합 검수"를 정확히 할 수 있습니다.
 */
export class IngredientDto {
  @ApiProperty({ example: '살리실산(BHA)' })
  @IsString()
  @Length(1, 100)
  name: string;

  @ApiPropertyOptional({
    enum: AVOID_PRESETS,
    nullable: true,
    example: null,
    description: '기피 성분 프리셋과 연결',
  })
  @ValidateIf((_, v) => v !== undefined && v !== null)
  @IsIn(AVOID_PRESETS)
  avoidCode?: string | null;

  @ApiPropertyOptional({
    enum: CURRENT_ACTIVES,
    nullable: true,
    example: 'aha_bha',
    description: '액티브 성분과 연결',
  })
  @ValidateIf((_, v) => v !== undefined && v !== null)
  @IsIn(CURRENT_ACTIVES)
  activeCode?: string | null;
}

export class ProductResponseDto {
  @ApiProperty({ example: '0193a5f2-7c1e-7b3a-9f4e-2d8c1a6b5e70' }) id: string;
  @ApiProperty({ example: '카밍 배리어 세럼' }) name: string;
  @ApiProperty({ example: 'Atelier Calme' }) brand: string;
  @ApiProperty({ enum: PRODUCT_CATEGORIES, example: 'serum' }) category: string;

  @ApiProperty({
    type: [IngredientDto],
    nullable: true,
    description:
      'null = 성분 정보 없음(UNKNOWN). [] 와 다름 — 확인되지 않은 제품은 기피 성분이 있는 사용자에게 추천하지 않음',
  })
  ingredients: IngredientDto[] | null;

  @ApiProperty({ enum: INGREDIENT_DATA_STATUSES, example: 'VERIFIED' })
  ingredientDataStatus: string;

  @ApiProperty({
    type: [String],
    example: ['판테놀', '세라마이드 NP'],
    description: '카드에 보여줄 주요 성분',
  })
  keyIngredients: string[];

  @ApiProperty({
    example: '민감한 피부의 장벽을 다독이는 세럼',
    nullable: true,
    type: String,
  })
  description: string | null;

  @ApiProperty({
    example: '/images/serum-marble.jpg',
    nullable: true,
    type: String,
  })
  imageUrl: string | null;

  @ApiProperty({ example: false, description: '가상의 테스트 제품 여부' })
  isSample: boolean;
  @ApiProperty({ example: '2026-12-04T09:00:00.000Z' }) createdAt: string;
  @ApiProperty({ example: '2026-12-04T09:00:00.000Z' }) updatedAt: string;
}

export class CreateProductDto {
  @ApiProperty({ example: '카밍 배리어 세럼' })
  @IsString()
  @Length(1, 100)
  name: string;

  @ApiProperty({ example: 'Atelier Calme' })
  @IsString()
  @Length(1, 60)
  brand: string;

  @ApiProperty({ enum: PRODUCT_CATEGORIES, example: 'serum' })
  @IsIn(PRODUCT_CATEGORIES)
  category: string;

  @ApiPropertyOptional({
    type: [IngredientDto],
    nullable: true,
    description: '모르면 null 또는 생략 (UNKNOWN)',
  })
  @ValidateIf((_, v) => v !== undefined && v !== null)
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => IngredientDto)
  ingredients?: IngredientDto[] | null;

  @ApiPropertyOptional({
    enum: INGREDIENT_DATA_STATUSES,
    description:
      '생략 시: 성분이 있으면 VERIFIED가 아니라 관리자가 지정해야 함 (서비스에서 검증 · STEP 07-2)',
  })
  @IsOptional()
  @IsIn(INGREDIENT_DATA_STATUSES)
  ingredientDataStatus?: string;

  @ApiProperty({ type: [String], example: ['판테놀', '세라마이드 NP'] })
  @IsArray()
  @ArrayMaxSize(5)
  @IsString({ each: true })
  @Length(1, 60, { each: true })
  keyIngredients: string[];

  @ApiPropertyOptional({
    example: '민감한 피부의 장벽을 다독이는 세럼',
    nullable: true,
    type: String,
  })
  @ValidateIf((_, v) => v !== undefined && v !== null)
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @ApiPropertyOptional({
    example: 'https://cdn.musely.app/products/serum.jpg',
    nullable: true,
    type: String,
  })
  @ValidateIf((_, v) => v !== undefined && v !== null)
  @Matches(IMAGE_URL_PATTERN, {
    message: 'imageUrl must be an http(s) URL or a path starting with /',
  })
  @MaxLength(500)
  imageUrl?: string | null;
}

/** PATCH — 모든 필드 선택 */
export class UpdateProductDto extends PartialType(CreateProductDto) {}

export class ProductListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: PRODUCT_CATEGORIES })
  @IsOptional()
  @IsIn(PRODUCT_CATEGORIES)
  category?: string;

  @ApiPropertyOptional({
    description: '제품명 · 브랜드 검색어',
    example: '세럼',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(1, 50)
  q?: string;
}

export class ProductListResponseDto {
  @ApiProperty({ type: [ProductResponseDto] }) items: ProductResponseDto[];
  @ApiProperty({ example: 42 }) total: number;
  @ApiProperty({ example: 1 }) page: number;
  @ApiProperty({ example: 20 }) limit: number;
}
