// Flat ESLint config, loaded by the root eslint.config.mjs.
import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

/**
 * Pure logic (priority algorithm, domain rules) must be deterministic and portable to the
 * future Supabase-backed server: no clock, randomness, browser or storage APIs.
 * Callers inject `now` and IDs.
 */
const purity = {
  files: ['src/server/algorithms/**/*.ts', 'src/server/domain/**/*.ts'],
  ignores: ['**/*.test.ts'],
  rules: {
    'no-restricted-globals': [
      'error',
      { name: 'window', message: 'Pure logic cannot use browser APIs.' },
      { name: 'document', message: 'Pure logic cannot use browser APIs.' },
      { name: 'indexedDB', message: 'Storage goes through repositories.' },
      { name: 'localStorage', message: 'Storage goes through repositories.' },
      { name: 'crypto', message: 'IDs are injected by the caller.' },
    ],
    'no-restricted-properties': [
      'error',
      { object: 'Date', property: 'now', message: 'Pass `now` in from the caller.' },
      { object: 'Math', property: 'random', message: 'Pure logic must be deterministic.' },
    ],
    'no-restricted-syntax': [
      'error',
      {
        selector: "NewExpression[callee.name='Date'][arguments.length=0]",
        message: '`new Date()` reads the clock; pass `now` in from the caller.',
      },
    ],
  },
};

export default defineConfig([
  globalIgnores([
    '**/node_modules/**',
    '**/.next/**',
    '**/out/**',
    '**/coverage/**',
    '**/playwright-report/**',
    '**/test-results/**',
    'next-env.d.ts',
    'docs/**',
  ]),
  ...nextVitals,
  ...nextTs,
  {
    files: ['**/*.cjs'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  purity,
]);
