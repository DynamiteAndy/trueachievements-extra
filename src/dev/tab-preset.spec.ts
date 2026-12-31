import { readTabPreset, tabPresetKey } from './tab-preset';

describe('tab-preset', () => {
  const read = (preset: unknown): ReturnType<typeof readTabPreset> => {
    sessionStorage.setItem(tabPresetKey, JSON.stringify(preset));
    return readTabPreset();
  };

  test('should be nothing without the key', () => {
    expect(readTabPreset()).toBeUndefined();
  });

  test.each([
    ['the script off', { script: 'off' }, { scriptOff: true, capture: false }],
    ['capture mode, script off', { script: 'off', capture: true }, { scriptOff: true, capture: true }],
    ['capture mode, script on its saved settings', { capture: true }, { scriptOff: false, capture: true }],
    [
      'capture mode, script on a preset',
      { capture: true, base: 'off', set: { 'allPages.emojis': true } },
      { scriptOff: false, capture: true, settings: { base: 'off', set: { 'allPages.emojis': true } } }
    ],
    ['settings alone', { base: 'all' }, { scriptOff: false, capture: false, settings: { base: 'all', set: {} } }]
  ])('should read %s', (_, preset, expected) => {
    expect(read(preset)).toEqual(expected);
  });

  test.each([
    ['not an object', ['off'], 'needs an object'],
    ['nothing asked for', {}, 'needs a base'],
    ['capture false alone', { capture: false }, 'needs a base'],
    ['a misspelt name', { script: 'off', captrue: true }, 'takes no captrue'],
    ['an unknown script value', { script: 'on' }, 'script can only be off'],
    ['a capture that is not true or false', { capture: 'yes' }, 'capture is true or false'],
    ['settings with the script off', { script: 'off', base: 'off' }, 'takes no settings with the script off'],
    ['an unknown base', { base: 'none' }, 'needs a base'],
    ['a set without a base', { capture: true, set: { 'allPages.emojis': true } }, 'needs a base'],
    ['a set that is not an object', { base: 'off', set: ['a'] }, 'needs a base']
  ])('should throw for %s', (_, preset, message) => {
    expect(() => read(preset)).toThrow(message);
  });

  test('should throw for a value that is not JSON', () => {
    sessionStorage.setItem(tabPresetKey, 'off');

    expect(() => readTabPreset()).toThrow(SyntaxError);
  });
});
