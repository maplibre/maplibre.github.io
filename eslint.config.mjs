import tseslint from 'typescript-eslint';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import astro from 'eslint-plugin-astro';

/**
 * The rules that next/core-web-vitals and next/typescript applied, without the Next.js plugin
 * (there is no Next.js any more): TypeScript's recommended rules, React's JSX rules, the hooks
 * rules, the accessibility rules Next enabled, and Astro's recommended rules for .astro files.
 */
export default tseslint.config(
  {
    ignores: [
      'out/**',
      '.out-next/**',
      '.out-old*/**',
      '.dist-next/**',
      '.dist-old*/**',
      'dist/**',
      '.astro/**',
      'public/**',
      'node_modules/**',
      'docs/history/migration/baseline/**',
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { react, 'react-hooks': reactHooks, 'jsx-a11y': jsxA11y },
    settings: { react: { version: 'detect' } },
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs['jsx-runtime'].rules,
      ...reactHooks.configs.recommended.rules,
      // The subset of jsx-a11y that next/core-web-vitals turned on
      'jsx-a11y/alt-text': 'warn',
      'jsx-a11y/aria-props': 'warn',
      'jsx-a11y/aria-proptypes': 'warn',
      'jsx-a11y/aria-unsupported-elements': 'warn',
      'jsx-a11y/role-has-required-aria-props': 'warn',
      'jsx-a11y/role-supports-aria-props': 'warn',
      // Next turned these off for React 17+ and TypeScript projects
      'react/prop-types': 'off',
      'react/no-unknown-property': 'off',
      'react/display-name': 'off',
      'react/no-unescaped-entities': 'off',
      'react/jsx-no-target-blank': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // Keep links consistent: use <SmartLink> instead of raw target="_blank" anchors.
      'no-restricted-syntax': [
        'warn',
        {
          selector: "JSXOpeningElement[name.name='a'] > JSXAttribute[name.name='target'][value.value='_blank']",
          message: 'Use <SmartLink> from @/components/ui for external links.',
        },
      ],
    },
  },
  ...astro.configs.recommended,
);
