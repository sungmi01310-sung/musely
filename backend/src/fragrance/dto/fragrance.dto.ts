import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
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
import { OCCASIONS, SCENT_FAMILIES } from '../../common/types/beauty.js';
import {
  IMAGE_URL_PATTERN,
  INGREDIENT_DATA_STATUSES,
  IngredientDto,
} from '../../product/dto/product.dto.js';

/**
 * 향수 — 향 노트(top/heart/base: 향의 분위기)와 ingredients(실제 구성 성분)는 서로 다른 정보입니다.
 * 기피 성분 필터(알코올 · 향료 · 에센셜오일 등)는 ingredients로만 판단합니다.
 */
export class FragranceResponseDto {
  @ApiProperty({ example: '0193a5f2-7c1e-7b3a-9f4e-2d8c1a6b5e71' }) id: string;
  @ApiProperty({ example: '우드 앤 리넨' }) name: string;
  @ApiProperty({ example: 'Maison Lune' }) brand: string;

  @ApiProperty({
    enum: SCENT_FAMILIES,
    isArray: true,
    example: ['woody', 'musk'],
    description: '첫 번째가 대표 계열',
  })
  scentFamilies: string[];

  @ApiProperty({
    example: '오 드 퍼퓸',
    nullable: true,
    type: String,
    description: '부향률 · 제형',
  })
  concentration: string | null;

  @ApiProperty({ type: [String], example: ['베르가못', '카다멈'] })
  topNotes: string[];
  @ApiProperty({ type: [String], example: ['아이리스', '시더우드'] })
  heartNotes: string[];
  @ApiProperty({ type: [String], example: ['샌달우드', '화이트 머스크'] })
  baseNotes: string[];
  @ApiProperty({ enum: OCCASIONS, isArray: true, example: ['daily', 'office'] })
  occasions: string[];

  @ApiProperty({
    type: [IngredientDto],
    nullable: true,
    description: '실제 구성 성분 — null = 정보 없음(UNKNOWN)',
  })
  ingredients: IngredientDto[] | null;

  @ApiProperty({ enum: INGREDIENT_DATA_STATUSES, example: 'VERIFIED' })
  ingredientDataStatus: string;

  @ApiProperty({
    example: '포근한 리넨 위로 번지는 우디 향',
    nullable: true,
    type: String,
  })
  description: string | null;

  @ApiProperty({
    example: '/images/fragrance-clear.jpg',
    nullable: true,
    type: String,
  })
  imageUrl: string | null;

  @ApiProperty({ example: false }) isSample: boolean;
  @ApiProperty({ example: '2026-12-04T09:00:00.000Z' }) createdAt: string;
  @ApiProperty({ example: '2026-12-04T09:00:00.000Z' }) updatedAt: string;
}

export class CreateFragranceDto {
  @ApiProperty({ example: '우드 앤 리넨' })
  @IsString()
  @Length(1, 100)
  name: string;

  @ApiProperty({ example: 'Maison Lune' })
  @IsString()
  @Length(1, 60)
  brand: string;

  @ApiProperty({
    enum: SCENT_FAMILIES,
    isArray: true,
    example: ['woody', 'musk'],
    description: '첫 번째가 대표 계열',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsIn(SCENT_FAMILIES, { each: true })
  scentFamilies: string[];

  @ApiPropertyOptional({ example: '오 드 퍼퓸', nullable: true, type: String })
  @ValidateIf((_, v) => v !== undefined && v !== null)
  @IsString()
  @Length(1, 40)
  concentration?: string | null;

  @ApiProperty({ type: [String], example: ['베르가못'] })
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @Length(1, 40, { each: true })
  topNotes: string[];

  @ApiProperty({ type: [String], example: ['베르가못'] })
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @Length(1, 40, { each: true })
  heartNotes: string[];

  @ApiProperty({ type: [String], example: ['베르가못'] })
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @Length(1, 40, { each: true })
  baseNotes: string[];

  @ApiProperty({ enum: OCCASIONS, isArray: true, example: ['daily', 'office'] })
  @IsArray()
  @ArrayUnique()
  @IsIn(OCCASIONS, { each: true })
  occasions: string[];

  @ApiPropertyOptional({
    type: [IngredientDto],
    nullable: true,
    description: '모르면 null 또는 생략 (UNKNOWN)',
  })
  @ValidateIf((_, v) => v !== undefined && v !== null)
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => IngredientDto)
  ingredients?: IngredientDto[] | null;

  @ApiPropertyOptional({ enum: INGREDIENT_DATA_STATUSES })
  @IsOptional()
  @IsIn(INGREDIENT_DATA_STATUSES)
  ingredientDataStatus?: string;

  @ApiPropertyOptional({
    example: '포근한 리넨 위로 번지는 우디 향',
    nullable: true,
    type: String,
  })
  @ValidateIf((_, v) => v !== undefined && v !== null)
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @ApiPropertyOptional({
    example: 'https://cdn.musely.app/fragrances/wood-linen.jpg',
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

export class UpdateFragranceDto extends PartialType(CreateFragranceDto) {}

export class FragranceListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: SCENT_FAMILIES,
    description: '이 계열을 포함한 향수',
  })
  @IsOptional()
  @IsIn(SCENT_FAMILIES)
  family?: string;

  @ApiPropertyOptional({ description: '제품명 · 브랜드 검색어' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(1, 50)
  q?: string;
}

export class FragranceListResponseDto {
  @ApiProperty({ type: [FragranceResponseDto] }) items: FragranceResponseDto[];
  @ApiProperty({ example: 12 }) total: number;
  @ApiProperty({ example: 1 }) page: number;
  @ApiProperty({ example: 20 }) limit: number;
}
