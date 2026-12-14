import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// pnpm holds back a release until it's minimumReleaseAge minutes old (a day unless pnpm-workspace.yaml sets it), and
// an update that needs a newer one adds `name@version` to minimumReleaseAgeExclude. Once that version is old enough
// the entry does nothing, so the pre-commit hook runs this to drop it. Only exact versions are judged: a name alone or
// a range lets future releases through, which no publish date can retire
const defaultMinimumReleaseAge = 24 * 60;
const workspaceFile = join(import.meta.dirname, '../pnpm-workspace.yaml');

const exactVersion = /^(@?[^@\s]+)@(\d+\.\d+\.\d+[^\s|]*)$/;
const listItem = /^\s+-\s+(.*?)\s*$/;

export type PublishTimes = (name: string, version: string) => Promise<Date | undefined>;

export const minimumReleaseAge = (yaml: string): number => {
  const set = /^minimumReleaseAge:\s*(\d+)\s*$/m.exec(yaml);
  return set ? Number(set[1]) : defaultMinimumReleaseAge;
};

// The exclude list's exact-version entries published at least minimumReleaseAge before `now`, and the YAML without
// them (the key too once its list is empty, with the blank line before it). An entry whose publish time isn't known
// stays
export const pruneReleaseAgeExclude = async (
  yaml: string,
  publishedAt: PublishTimes,
  now: Date
): Promise<{ yaml: string; dropped: string[] }> => {
  const lines = yaml.split('\n');
  const key = lines.findIndex((line) => /^minimumReleaseAgeExclude:\s*$/.test(line));
  if (key === -1) {
    return { yaml, dropped: [] };
  }

  let end = key + 1;
  while (end < lines.length && listItem.test(lines[end])) {
    end++;
  }

  const ageMs = minimumReleaseAge(yaml) * 60 * 1000;
  const dropped: string[] = [];
  const kept: string[] = [];
  for (const line of lines.slice(key + 1, end)) {
    const entry = listItem.exec(line)![1].replace(/^(['"])(.*)\1$/, '$2');
    const pinned = exactVersion.exec(entry);
    const published = pinned ? await publishedAt(pinned[1], pinned[2]) : undefined;
    if (published && now.getTime() - published.getTime() >= ageMs) {
      dropped.push(entry);
    } else {
      kept.push(line);
    }
  }

  if (dropped.length === 0) {
    return { yaml, dropped };
  }

  const start = kept.length === 0 && key > 0 && lines[key - 1].trim() === '' ? key - 1 : key;
  const replacement = kept.length === 0 ? [] : [lines[key], ...kept];
  lines.splice(start, end - start, ...replacement);

  return { yaml: lines.join('\n'), dropped };
};

// From the registry's full metadata (the only one with publish times). A failed or slow request leaves the entry
const registryPublishTime: PublishTimes = async (name, version) => {
  const registry = (process.env.npm_config_registry ?? 'https://registry.npmjs.org/').replace(/\/?$/, '/');
  try {
    const response = await fetch(`${registry}${name.replace('/', '%2f')}`, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) {
      return undefined;
    }

    const time = ((await response.json()) as { time?: Record<string, string> }).time?.[version];
    return time ? new Date(time) : undefined;
  } catch {
    return undefined;
  }
};

if (import.meta.main) {
  try {
    const yaml = readFileSync(workspaceFile, 'utf8');
    const pruned = await pruneReleaseAgeExclude(yaml, registryPublishTime, new Date());
    if (pruned.dropped.length > 0) {
      writeFileSync(workspaceFile, pruned.yaml);
      console.log(`pnpm-workspace.yaml: dropped ${pruned.dropped.join(', ')} (old enough for pnpm's release age)`);
    }
  } catch (error) {
    // A commit never fails over this
    console.warn('prune-release-age-exclude:', error);
  }
}
