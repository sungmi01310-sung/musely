import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';
import { OCCASIONS, SCENT_FAMILIES } from '../../common/types/beauty.js';
import { IngredientDto } from '../../product/dto/product.dto.js';

export class FragranceResponseDto {
  @ApiProperty({ example: 'frg_01JD7K2Q8R' })
  id: string;

  @ApiProperty({ example: '우드 앤 리넨' })
  name: string;

  @ApiProperty({ example: 'Maison Lune' })
  brand: string;

  @ApiProperty({
    enum: SCENT_FAMILIES,
    example: 'woody',
    description: '대표 향 계열',
  })
  family: string;

  @ApiProperty({
    enum: SCENT_FAMILIES,
    isArray: true,
    example: ['woody', 'musk'],
    description: '함께 매칭되는 계열',
  })
  families: string[];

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
    description: '알코올 · 향료 · 에센셜오일 등 기피 성분 필터용',
  })
  ingredients: IngredientDto[];

  @ApiProperty({
    example: '포근한 리넨 위로 번지는 우디 향',
    nullable: true,
    type: String,
  })
  description: string | null;

  @ApiProperty({
    example: 'https://cdn.musely.app/fragrances/wood-linen.jpg',
    nullable: true,
    type: String,
  })
  imageUrl: string | null;

  @ApiProperty({ example: '2026-12-04T09:00:00.000Z' })
  createdAt: string;

  @ApiProperty({ example: '2026-12-04T09:00:00.000Z' })
  updatedAt: string;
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

  @ApiProperty({ enum: SCENT_FAMILIES, example: 'woody' })
  @IsIn(SCENT_FAMILIES)
  family: string;

  @ApiProperty({
    enum: SCENT_FAMILIES,
    isArray: true,
    example: ['woody', 'musk'],
  })
  @IsArray()
  @ArrayUnique()
  @IsIn(SCENT_FAMILIES, { each: true })
  families: string[];

  @ApiPropertyOptional({ example: '오 드 퍼퓸', nullable: true, type: String })
  @ValidateIf((_, v) => v !== undefined && v !== null)
  @IsString()
  @Length(1, 40)
  concentration?: string | null;

  @ApiProperty({ type: [String], example: ['베르가못', '카다멈'] })
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @Length(1, 40, { each: true })
  topNotes: string[];

  @ApiProperty({ type: [String], example: ['아이리스', '시더우드'] })
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @Length(1, 40, { each: true })
  heartNotes: string[];

  @ApiProperty({ type: [String], example: ['샌달우드', '화이트 머스크'] })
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

  @ApiProperty({ type: [IngredientDto] })
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => IngredientDto)
  ingredients: IngredientDto[];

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
  @IsUrl({ require_protocol: true })
  imageUrl?: string | null;
}

export class UpdateFragranceDto extends PartialType(CreateFragranceDto) {}

export class FragranceListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: SCENT_FAMILIES })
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
  @ApiProperty({ type: [FragranceResponseDto] })
  items: FragranceResponseDto[];

  @ApiProperty({ example: 12 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;
}
