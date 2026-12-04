// ESLint (flat config) — TypeScript 타입 정보 기반 검사 + Prettier와 충돌하는 규칙 끄기
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['src/generated/**', 'dist/**', 'coverage/**', 'node_modules/**', '.agents/**', '.claude/**', 'eslint.config.mjs', 'vitest.config*.ts'] },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  prettier,
  {
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // 비동기 호출을 await 없이 흘려보내지 않기 (오류가 사라짐)
      '@typescript-eslint/no-floating-promises': 'error',
      // 아직 구현 전인 서비스 메서드의 매개변수는 _ 접두사로 표시
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // ⚠️ consistent-type-imports는 켜지 않음: 주입받는 클래스를 import type으로 바꾸면 DI가 깨짐
    },
  },
  {
    // 테스트에서는 supertest 응답(any) 검사를 허용
    files: ['**/*.spec.ts', 'test/**/*.ts'],
    rules: {
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/unbound-method': 'off',
    },
  },
);
