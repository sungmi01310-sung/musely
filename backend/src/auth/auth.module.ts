import { Module } from '@nestjs/common';
import { MemberModule } from '../member/member.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

/** STEP 07: PassportModule · JwtStrategy · LocalStrategy · JwtAuthGuard · RolesGuard 추가 */
@Module({
  imports: [MemberModule],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
