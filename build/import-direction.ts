// Lint's import rules for each folder of src (oxlint.config.mts), worked out from the order the folders may import each
// other in. An override's list of restricted imports replaces the one above it, so each repeats what holds everywhere
import type { OxlintOverride } from 'oxlint';

// The folders in order: each may import only those before it, through their aliases
const chain = ['lib', 'site', 'storage', 'fetch', 'page', 'ui', 'features'];
const order = `${chain.join(' ← ')} (the project skill: SKILL.md, Where code goes).`;

interface RestrictedPath {
  name: string;
  message: string;
}

interface RestrictedPattern {
  group: string[];
  message: string;
}

export const compat: RestrictedPath = {
  name: 'preact/compat',
  message:
    'Import from preact (createPortal and the rest are in its core): preact/compat installs a global options hook that reorders attributes, which made static-render specs flaky (the project skill: testing.md).'
};

const storiesOnly =
  "Storybook's helpers are for stories only (*.stories.tsx): imported here, they'd go into the userscript.";
const storybook: RestrictedPath = { name: '@ta-x-storybook', message: storiesOnly };
const storybookPath: RestrictedPattern = { group: ['**/.storybook', '**/.storybook/**'], message: storiesOnly };

const ownBarrel = (folder: string, more = ''): RestrictedPath => ({
  name: `@ta-x-${folder}`,
  message: `Inside src/${folder}, import by relative path: its own barrel would be a cycle.${more}`
});

const restricted = (files: string[], paths: RestrictedPath[], patterns: RestrictedPattern[] = []): OxlintOverride => ({
  files,
  rules: {
    'eslint/no-restricted-imports': ['error', { paths, ...(patterns.length > 0 && { patterns }) }]
  }
});

// The folders before `folder`, by relative path
const pastTheAlias = (folder: string): RestrictedPattern[] =>
  chain.slice(0, chain.indexOf(folder)).map((name) => ({
    group: [`../**/${name}`, `../**/${name}/**`],
    message: `Import from @ta-x-${name}, not past it into a file: specs spy on the alias (the project skill: folders.md, Imports go one way).`
  }));

const folderRule = (folder: string): OxlintOverride => {
  const later = chain.slice(chain.indexOf(folder) + 1);
  const only = `src/${folder} may only import the folders before it`;

  return restricted(
    [`./src/${folder}/**/*.ts`, `./src/${folder}/**/*.tsx`],
    [
      compat,
      storybook,
      ownBarrel(folder),
      ...later.map((name) => ({ name: `@ta-x-${name}`, message: `${only}: ${order}` }))
    ],
    [
      ...(later.length > 0
        ? [
            {
              // Up and out of the folder: one of the same name inside it (./ui) is its own
              group: later.flatMap((name) => [`../**/${name}`, `../**/${name}/**`]),
              message: `${only}, by relative path too: ${order}`
            }
          ]
        : []),
      ...pastTheAlias(folder),
      storybookPath
    ]
  );
};

// The later of two overrides for a file wins, so a folder's stories come after the folder
export const importDirection: OxlintOverride[] = [
  restricted(
    ['./src/*.ts', './src/*.tsx', './src/dev/**/*.ts', './src/dev/**/*.tsx'],
    [compat, storybook],
    [storybookPath]
  ),
  ...chain.map(folderRule),
  restricted(
    ['./src/ui/**/*.stories.tsx'],
    [
      compat,
      ownBarrel(
        'ui',
        ' (A ui story may import features, to show a component where a feature uses it: Storybook only, never in the userscript.)'
      )
    ],
    pastTheAlias('ui')
  ),
  restricted(['./src/features/**/*.stories.tsx'], [compat, ownBarrel('features')], pastTheAlias('features')),
  restricted(['./src/dev/**/*.stories.tsx'], [compat])
];
