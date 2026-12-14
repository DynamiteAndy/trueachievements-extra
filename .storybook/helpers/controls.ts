import type { Meta } from 'storybook-preact-rsbuild';

type Control = NonNullable<NonNullable<Meta['argTypes']>[string]>;
type ShownIf = NonNullable<Control['if']>;

// The groups the Controls panel shows a story's controls in, in this order: which captured page (or content) it's on;
// the script's own settings, named as the settings menu names them; and what's been done there, or how it was answered
type Group = 'Page' | 'Settings' | 'State';

// More options than this and they're a dropdown: up to it, every description shows without opening one
const mostAsRadio = 4;

// One of several, each option with what it shows in words (Storybook reads the labels only inside `control`). A list is
// for options that are words already
export const choice = (
  group: Group,
  name: string,
  options: Readonly<Record<string, string>> | readonly string[],
  shownIf?: ShownIf
) => {
  const labels: Record<string, string> = Array.isArray(options)
    ? Object.fromEntries((options as readonly string[]).map((option) => [option, option]))
    : { ...(options as Readonly<Record<string, string>>) };
  const values = Object.keys(labels);

  return {
    name,
    control: { type: values.length > mostAsRadio ? 'select' : 'radio', labels },
    options: values,
    table: { category: group },
    ...(shownIf && { if: shownIf })
  } satisfies Control;
};

// On or off
export const toggle = (group: Group, name: string, shownIf?: ShownIf) =>
  ({ name, control: 'boolean', table: { category: group }, ...(shownIf && { if: shownIf }) }) satisfies Control;

// One of the script's own on/off settings, by its label in the settings menu (stories.spec.ts checks it's one)
export const settingToggle = (label: string, shownIf?: ShownIf) => toggle('Settings', label, shownIf);

// An arg that isn't for the reader to change
export const noControl = { table: { disable: true } } satisfies Control;

// The name every story gives the control for what the reader has clicked
export const whatsDone = "What's been done";
