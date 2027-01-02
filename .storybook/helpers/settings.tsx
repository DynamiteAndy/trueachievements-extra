import { useEffect } from 'preact/hooks';

import type { Setting } from '@ta-x-storage';
import type { ComponentChildren } from 'preact';
import type { Decorator } from 'storybook-preact-rsbuild';

type Pairs = readonly (readonly [Setting<unknown>, unknown])[];

const setFor = (pairs: Pairs) => (): (() => void) => {
  const before = pairs.map(([setting]) => [setting, setting.peek()] as const);
  pairs.forEach(([setting, value]) => (setting.value = value));

  return () => before.forEach(([setting, value]) => (setting.value = value));
};

// A story's `beforeEach` that sets settings for it, and puts each back to what it was after it:
// `beforeEach: withSettings([settings.game.forum.keywords, ['guide']])`
export const withSettings = <T extends unknown[]>(...pairs: { [K in keyof T]: readonly [Setting<T[K]>, T[K]] }) =>
  setFor(pairs);

// The same for on/off settings: these on, for the story
export const settingsOn = (...on: Setting<boolean>[]) => setFor(on.map((setting) => [setting, true] as const));

// Settings as a story's args, so a control changes them: `const fromArgs = settingArgs({ on: settings.x })`, then
// `args: { on: false }, decorators: [..., fromArgs.decorator], beforeEach: fromArgs.beforeEach`. The decorator sets each
// setting from its arg before the story renders; beforeEach puts each back after the story
export const settingArgs = <T extends Record<string, unknown>>(map: { [K in keyof T]: Setting<T[K]> }) => {
  const settings = Object.entries(map) as [string, Setting<unknown>][];
  // What each was before the story, read on its first run only: Storybook runs beforeEach again on every control change
  let before: Map<Setting<unknown>, unknown> | undefined;

  return {
    decorator: ((Story, { args }) => {
      // Storybook leaves out an arg whose control is hidden: its setting is as it was before the story
      settings.forEach(([key, setting]) => {
        setting.value = key in args ? args[key] : before?.get(setting);
      });

      return <Story />;
    }) as Decorator,
    beforeEach: () => {
      before ??= new Map(settings.map(([, setting]) => [setting, setting.peek()]));

      return () => {
        before?.forEach((value, setting) => (setting.value = value));
        before = undefined;
      };
    }
  };
};

// An `expanded` arg for stories of panels that hold an Accordion or another .ta-x-accordion toggle (whose open state is
// its own): after each render, a toggle whose aria-expanded doesn't match the arg is clicked, as a user would
const MatchExpanded = ({
  expanded,
  root,
  children
}: {
  expanded: boolean;
  root: HTMLElement;
  children: ComponentChildren;
}) => {
  useEffect(() => {
    root.querySelectorAll<HTMLElement>('.ta-x-accordion[aria-expanded]').forEach((header) => {
      if ((header.getAttribute('aria-expanded') === 'true') !== expanded) {
        header.click();
      }
    });
  }, [expanded, root]);

  return <>{children}</>;
};

export const expandedArg: Decorator = (Story, { args, canvasElement }) =>
  'expanded' in args ? (
    <MatchExpanded expanded={Boolean(args.expanded)} root={canvasElement}>
      <Story />
    </MatchExpanded>
  ) : (
    <Story />
  );
