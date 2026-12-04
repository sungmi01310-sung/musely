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
  CreateProductDto,
  ProductListQueryDto,
  ProductListResponseDto,
  ProductResponseDto,
  UpdateProductDto,
} from './dto/product.dto.js';
import { ProductService } from './product.service.js';

/** 조회는 누구나, 등록 · 수정 · 삭제는 관리자(ADMIN)만 */
@ApiTags('Products')
@ApiErrorResponses(501)
@Controller('products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Get()
  @ApiOperation({ summary: '화장품 목록' })
  @ApiOkResponse({ type: ProductListResponseDto })
  @ApiErrorResponses(400)
  list(@Query() query: ProductListQueryDto) {
    return this.productService.list(query);
  }

  @Get(':id')
  @ApiOperation({ summary: '화장품 상세' })
  @ApiOkResponse({ type: ProductResponseDto })
  @ApiErrorResponses(404)
  get(@Param('id') id: string) {
    return this.productService.get(id);
  }

  @Post()
  @Auth(MemberRole.Admin)
  @ApiOperation({ summary: '화장품 등록 (관리자)' })
  @ApiCreatedResponse({ type: ProductResponseDto })
  @ApiErrorResponses(400)
  create(@Body() dto: CreateProductDto) {
    return this.productService.create(dto);
  }

  @Patch(':id')
  @Auth(MemberRole.Admin)
  @ApiOperation({ summary: '화장품 수정 (관리자)' })
  @ApiOkResponse({ type: ProductResponseDto })
  @ApiErrorResponses(400, 404)
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productService.update(id, dto);
  }

  @Delete(':id')
  @Auth(MemberRole.Admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '화장품 삭제 (관리자)' })
  @ApiNoContentResponse({ description: '삭제 완료' })
  @ApiErrorResponses(404)
  remove(@Param('id') id: string) {
    return this.productService.remove(id);
  }
}
