import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import jsxA11y from 'eslint-plugin-jsx-a11y'

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'showcase/dist/**',
      'node_modules/**',
      'agents/**',
      'icon-packs/**',
      'tools/**',
    ],
  },
  {
    files: ['src/**/*.{ts,tsx}', 'showcase/**/*.{ts,tsx}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      '@typescript-eslint': tseslint.plugin,
      'react-hooks': reactHooks,
      'jsx-a11y': jsxA11y,
    },
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      // Rules of Hooks + security: strictly enforced as errors.
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      // Sigrid toolkit ARIA patterns:
      // - Tailwind v4 removes list markers, so `role="list"` is intentional for Safari VoiceOver.
      // - Roving-tabindex widgets (`radiogroup`, `option`, `gridcell`) manage focus on descendants or via aria-activedescendant.
      // - Scroll regions, programmatic focus headings, resize handles, popovers and composers intentionally use `tabIndex` / `autoFocus`.
      'jsx-a11y/no-redundant-roles': 'off',
      'jsx-a11y/interactive-supports-focus': 'off',
      'jsx-a11y/no-noninteractive-tabindex': 'off',
      'jsx-a11y/no-autofocus': 'off',
      'jsx-a11y/media-has-caption': 'off',
      'jsx-a11y/no-noninteractive-element-interactions': 'warn',
      'jsx-a11y/no-static-element-interactions': 'warn',
      'jsx-a11y/click-events-have-key-events': 'warn',
      'jsx-a11y/label-has-associated-control': 'warn',
      'jsx-a11y/role-has-required-aria-props': 'warn',
      'jsx-a11y/no-interactive-element-to-noninteractive-role': 'warn',
    },
  },
)
