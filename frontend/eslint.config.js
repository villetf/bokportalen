import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import stylistic from '@stylistic/eslint-plugin';

export default defineConfig(
   globalIgnores(['dist']), {
      extends: [js.configs.recommended, ...tseslint.configs.recommended],
      files: ['**/*.{ts,tsx,js,jsx}'],
      plugins: {
         '@stylistic': stylistic,
      },
      languageOptions: {
         ecmaVersion: 2020,
         globals: globals.browser,
      },
      rules: {
         '@stylistic/no-multiple-empty-lines': ['error', { max: 3, maxBOF: 0 }],
         '@stylistic/quotes': ['error', 'single'],
         '@stylistic/indent': ['error', 3],
         'no-var': 'error',
         'prefer-const': 'error',
         '@stylistic/semi': ['warn', 'always'],
         '@stylistic/space-before-function-paren': ['error', 'never'],
         '@stylistic/block-spacing': ['error', 'never'],
         'no-unused-vars': 'off',
         '@typescript-eslint/no-unused-vars': 'warn',
         '@stylistic/no-trailing-spaces': 'error',
         '@stylistic/brace-style': ['error', '1tbs'],
         'no-self-compare': 'error',
         camelcase: 'error',
         'capitalized-comments': ['error', 'always', {'ignorePattern': '.*.js$', 'ignoreConsecutiveComments': true}],
         curly: ['error', 'all'],
         'id-length': ['warn', {'min': 1, 'max': 45, 'exceptions': ['a', 'b', 'i']}],
         'max-depth': ['warn', {'max': 4}],
         '@stylistic/multiline-comment-style': ['error', 'separate-lines'],
         'no-else-return': 'error',
         'no-inline-comments': 'warn',
         'no-lone-blocks': 'error',
         'no-lonely-if': 'error',
         'no-mixed-operators': 'error',
         'no-multi-assign': 'error',
         'no-useless-catch': 'error',
         'no-useless-return': 'error',
         'prefer-regex-literals': 'error',
         '@stylistic/spaced-comment': ['error', 'always'],
         '@stylistic/arrow-spacing': ['error', {'before': true, 'after': true}],
         '@stylistic/comma-spacing': 'error',
         '@stylistic/comma-style': 'error',
         '@stylistic/function-call-spacing': 'error',
         '@stylistic/implicit-arrow-linebreak': 'error',
         '@stylistic/key-spacing': 'error',
         '@stylistic/keyword-spacing': 'error',
         '@stylistic/max-len': ['error', {'code': 250, 'ignoreComments': true, 'ignoreUrls': true, 'ignoreStrings': true, 'ignoreTemplateLiterals': true}],
         '@stylistic/no-multi-spaces': 'error',
         '@stylistic/no-whitespace-before-property': 'error',
         '@stylistic/semi-spacing': 'error',
         '@stylistic/space-before-blocks': 'error',
         '@stylistic/wrap-regex': 'error',
         '@typescript-eslint/no-explicit-any': 'off'
      },
   },
);
