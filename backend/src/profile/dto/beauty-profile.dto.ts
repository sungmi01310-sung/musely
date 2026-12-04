import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsString,
  Length,
  ValidateIf,
} from 'class-validator';
import {
  AVOID_MAX_COUNT,
  CONCERNS,
  CURRENT_ACTIVES,
  INGREDIENT_MAX_LENGTH,
  OCCASIONS,
  SCENT_FAMILIES,
  SKIN_TYPES,
} from '../../common/types/beauty.js';

const trimEach = ({ value }: { value: unknown }) =>
  Array.isArray(value)
    ? (value as unknown[]).map((v) =>
        typeof v === 'string'
          ? v.normalize('NFC').replace(/\s+/g, ' ').trim()
          : v,
      )
    : value;

/**
 * 뷰티 프로필 요청 — frontend/src/types/beauty-profile.ts 의 BeautyProfile과 같은 필드
 * POST /profiles, PUT /profiles/me 모두 "전체 값"을 보냅니다.
 */
export class BeautyProfileDto {
  @ApiProperty({ enum: SKIN_TYPES, example: 'combination' })
  @IsIn(SKIN_TYPES)
  skinType: string;

  @ApiProperty({ enum: CONCERNS, isArray: true, example: ['acne', 'redness'] })
  @IsArray()
  @ArrayUnique()
  @IsIn(CONCERNS, { each: true })
  concerns: string[];

  @ApiProperty({
    type: [String],
    example: ['alcohol', '실리콘'],
    description:
      '기본 코드(alcohol · fragrance · paraben · essential_oil) 또는 직접 입력한 성분명. 추천에서 "절대 완화하지 않는" 하드 필터.',
  })
  @Transform(trimEach)
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(AVOID_MAX_COUNT)
  @IsString({ each: true })
  @Length(1, INGREDIENT_MAX_LENGTH, { each: true })
  avoidIngredients: string[];

  @ApiProperty({ enum: CURRENT_ACTIVES, isArray: true, example: ['retinol'] })
  @IsArray()
  @ArrayUnique()
  @IsIn(CURRENT_ACTIVES, { each: true })
  currentActives: string[];

  @ApiProperty({
    enum: SCENT_FAMILIES,
    isArray: true,
    example: ['woody', 'musk'],
    description: '향 단계를 건너뛰면 []',
  })
  @IsArray()
  @ArrayUnique()
  @IsIn(SCENT_FAMILIES, { each: true })
  preferredScentFamilies: string[];

  @ApiProperty({
    enum: OCCASIONS,
    nullable: true,
    example: 'date',
    description: '선택 안 함 · 건너뛰기 시 null (생략 불가)',
  })
  @ValidateIf((_, v) => v !== null)
  @IsIn(OCCASIONS)
  occasion: string | null;
}

export class BeautyProfileResponseDto extends BeautyProfileDto {
  @ApiProperty({ example: 'prf_01JD7K2Q8R' })
  id: string;

  @ApiProperty({ example: '2026-12-04T09:00:00.000Z' })
  createdAt: string;

  @ApiProperty({ example: '2026-12-04T09:00:00.000Z' })
  updatedAt: string;
}
