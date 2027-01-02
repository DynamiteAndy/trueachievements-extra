import { minimumReleaseAge, pruneReleaseAgeExclude } from '../../build/prune-release-age-exclude';

import type { PublishTimes } from '../../build/prune-release-age-exclude';

describe('build/prune-release-age-exclude', () => {
  const now = new Date('2026-12-13T12:00:00Z');
  const hoursAgo = (hours: number): Date => new Date(now.getTime() - hours * 60 * 60 * 1000);
  const published =
    (times: Record<string, Date>): PublishTimes =>
    async (name, version) =>
      times[`${name}@${version}`];

  const workspace = (entries: string[]): string =>
    ['engineStrict: true', '', 'minimumReleaseAgeExclude:', ...entries.map((entry) => `  - ${entry}`), ''].join('\n');

  test('should drop an entry a day old and keep one under a day', async () => {
    const result = await pruneReleaseAgeExclude(
      workspace(['old-package@4.0.1', "'@scope/new-package@0.5.4'"]),
      published({ 'old-package@4.0.1': hoursAgo(24), '@scope/new-package@0.5.4': hoursAgo(23) }),
      now
    );

    expect(result.dropped).toEqual(['old-package@4.0.1']);
    expect(result.yaml).toBe(workspace(["'@scope/new-package@0.5.4'"]));
  });

  test('should take the key and the blank line before it away with its last entry', async () => {
    const result = await pruneReleaseAgeExclude(
      workspace(['old-package@4.0.1']),
      published({ 'old-package@4.0.1': hoursAgo(48) }),
      now
    );

    expect(result.yaml).toBe('engineStrict: true\n');
  });

  test("should keep an entry whose publish time isn't known", async () => {
    const yaml = workspace(['old-package@4.0.1']);
    const result = await pruneReleaseAgeExclude(yaml, published({}), now);

    expect(result).toEqual({ yaml, dropped: [] });
  });

  test('should keep a name alone or a range, which no publish date retires', async () => {
    const lookup = vi.fn<PublishTimes>(async () => hoursAgo(48));
    const yaml = workspace(['whole-package', 'ranged@1.0.0 || 1.0.1']);
    const result = await pruneReleaseAgeExclude(yaml, lookup, now);

    expect(result.dropped).toEqual([]);
    expect(lookup).not.toHaveBeenCalled();
  });

  test("should judge age by the file's own minimumReleaseAge", async () => {
    const yaml = `minimumReleaseAge: 4320\n${workspace(['old-package@4.0.1'])}`;
    const result = await pruneReleaseAgeExclude(yaml, published({ 'old-package@4.0.1': hoursAgo(48) }), now);

    expect(minimumReleaseAge(yaml)).toBe(4320);
    expect(result.dropped).toEqual([]);
  });
});
