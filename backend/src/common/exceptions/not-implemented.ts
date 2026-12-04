import { NotImplementedException } from '@nestjs/common';

/**
 * 아직 구현되지 않은 API — 501 Not Implemented
 * DB · 인증이 필요한 기능을 "성공한 것처럼" 응답하지 않기 위해 사용합니다.
 */
export function notImplemented(step: string, feature: string): never {
  throw new NotImplementedException({
    message: `${feature} 기능은 아직 구현되지 않았어요. (${step}에서 구현 예정)`,
    code: 'NOT_IMPLEMENTED',
  });
}
