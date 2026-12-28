import { defineConfig } from 'oxlint';

import { compat, importDirection } from './build/import-direction.ts';

export default defineConfig({
  options: {
    typeAware: true,
    typeCheck: true
  },
  plugins: ['import', 'oxc', 'unicorn', 'typescript', 'react', 'jsx-a11y'],
  jsPlugins: ['eslint-plugin-storybook'],
  rules: {
    'eslint/no-restricted-imports': ['error', { paths: [compat] }],
    'typescript/no-unused-expressions': [
      'error',
      {
        allowShortCircuit: true,
        allowTernary: true
      }
    ],
    'import/named': 'error',
    'eslint/no-console': 'warn',
    'eslint/curly': 'error',
    'eslint/eqeqeq': 'error',
    'eslint/array-callback-return': 'error',
    'eslint/no-self-compare': 'error',
    'eslint/preserve-caught-error': 'error',
    'eslint/no-param-reassign': 'error',
    'oxc/no-accumulating-spread': 'error',
    'react/button-has-type': 'error',
    'react/jsx-key': 'error',
    'react/no-danger': 'error',
    'react/rules-of-hooks': 'error',
    'react/exhaustive-deps': 'warn',
    'eslint/no-restricted-globals': [
      'error',
      {
        name: 'unsafeWindow',
        message:
          'unsafeWindow is banned (it exposes the script to the page). The only exception is src/dev/devtools-hook.ts, for the Preact DevTools hook in dev builds. Reach site globals through markup (e.g. javascript: hrefs) instead.'
      }
    ],
    'eslint/no-restricted-properties': [
      'error',
      {
        property: 'unsafeWindow',
        message:
          'unsafeWindow is banned (it exposes the script to the page). The only exception is src/dev/devtools-hook.ts, for the Preact DevTools hook in dev builds. Reach site globals through markup (e.g. javascript: hrefs) instead.'
      }
    ],
    'import/no-duplicates': 'error',
    'import/no-cycle': 'error',
    'typescript/no-explicit-any': 'error',
    'typescript/ban-ts-comment': 'error',
    'typescript/no-misused-promises': 'error',
    'typescript/no-unnecessary-type-assertion': 'error',
    'typescript/no-deprecated': 'error',
    'typescript/use-unknown-in-catch-callback-variable': 'error',
    'jsx-a11y/aria-props': 'error',
    'jsx-a11y/aria-proptypes': 'error',
    'jsx-a11y/aria-role': 'error',
    'jsx-a11y/role-has-required-aria-props': 'error',
    'jsx-a11y/role-supports-aria-props': 'error',
    'jsx-a11y/aria-unsupported-elements': 'error',
    'jsx-a11y/alt-text': 'error',
    'jsx-a11y/no-aria-hidden-on-focusable': 'error',
    'jsx-a11y/tabindex-no-positive': 'error',
    'jsx-a11y/no-redundant-roles': 'error',
    'jsx-a11y/interactive-supports-focus': 'error',
    'jsx-a11y/aria-activedescendant-has-tabindex': 'error',
    'jsx-a11y/heading-has-content': 'error',
    'jsx-a11y/no-autofocus': 'error',
    'jsx-a11y/iframe-has-title': 'error',
    'jsx-a11y/anchor-has-content': 'error',
    'jsx-a11y/anchor-is-valid': 'off',
    'jsx-a11y/click-events-have-key-events': 'off',
    'jsx-a11y/control-has-associated-label': 'off',
    'jsx-a11y/label-has-associated-control': 'off',
    'jsx-a11y/no-noninteractive-element-interactions': 'off',
    'jsx-a11y/no-static-element-interactions': 'off',
    'jsx-a11y/prefer-tag-over-role': 'off'
  },
  overrides: [
    {
      plugins: ['import', 'oxc', 'unicorn', 'typescript', 'vitest', 'react', 'jsx-a11y'],
      files: [
        './src/**/*.spec.ts',
        './src/**/*.spec.tsx',
        './src/**/*.spec-helpers.ts',
        './test/**/*.spec.ts',
        './test/**/*.spec.tsx'
      ],
      rules: {
        'vitest/no-conditional-expect': 'error',
        'vitest/no-identical-title': 'error',
        'vitest/expect-expect': [
          'error',
          {
            assertFunctionNames: ['expect', 'expect*', 'assert*']
          }
        ],
        'vitest/prefer-to-be': 'error',
        'vitest/no-standalone-expect': 'error',
        'vitest/no-restricted-vi-methods': [
          'error',
          {
            stubGlobal: 'Use stubPageGlobal from @ta-x-test, which puts the global back after the test.',
            unstubAllGlobals: "It takes away the setup's Tampermonkey mocks too: use stubPageGlobal from @ta-x-test.",
            useFakeTimers: 'Use useFakeTimers from @ta-x-test, which puts the real ones back after the test.',
            useRealTimers: 'useFakeTimers from @ta-x-test puts the real ones back after the test.'
          }
        ],
        'vitest/no-focused-tests': 'error',
        'vitest/no-disabled-tests': 'error',
        'vitest/warn-todo': 'error',
        'vitest/no-conditional-tests': 'error',
        'vitest/valid-title': 'error',
        'vitest/hoisted-apis-on-top': 'error',
        'vitest/prefer-spy-on': 'error',
        'vitest/require-to-throw-message': 'error',
        'vitest/valid-expect': 'off',
        'eslint/no-console': 'off'
      }
    },
    {
      files: ['./build/**/*.ts', './test/tools/**/*.ts'],
      rules: {
        'eslint/no-console': 'off'
      }
    },
    {
      files: ['./src/dev/devtools-hook.ts'],
      rules: {
        'eslint/no-restricted-globals': 'off',
        'eslint/no-restricted-properties': 'off'
      }
    },
    ...importDirection,
    // The two places that show markup as it is: another site's guide, once cleaned, and the changelog from the build
    {
      files: [
        './src/features/game/shared/guide-sites/CopiedBody/CopiedBody.tsx',
        './src/features/all-pages/settings-menu/SettingsMenu/SettingsMenu.tsx',
        '**/*.stories.tsx'
      ],
      rules: {
        'react/no-danger': 'off'
      }
    },
    {
      files: ['**/*.stories.tsx'],
      rules: {
        'storybook/await-interactions': 'error',
        'storybook/context-in-play-function': 'error',
        'storybook/default-exports': 'error',
        'storybook/static-csf-properties': 'error',
        'storybook/story-exports': 'error',
        'storybook/use-storybook-expect': 'error',
        'storybook/use-storybook-testing-library': 'error',
        'storybook/no-renderer-packages': 'error',
        'storybook/hierarchy-separator': 'warn',
        'storybook/no-redundant-story-name': 'warn',
        'storybook/prefer-pascal-case': 'warn'
      }
    },
    {
      files: ['.storybook/main.ts'],
      rules: {
        'storybook/no-uninstalled-addons': 'error'
      }
    }
  ]
});
