import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier';

/** Shared ESLint flat config for the Next.js apps. */
export default [
  { ignores: ['.next/**', 'next-env.d.ts', 'playwright-report/**', 'test-results/**'] },
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      // Generated DTOs must stay behind packages/core (NFR-14).
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: '@shopvirge/shopvirge-client', message: 'Use @shopvirge-ce/core instead.' },
          ],
        },
      ],
    },
  },
  prettier,
];
