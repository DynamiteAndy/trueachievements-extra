import { type ComponentChildren, Fragment } from 'preact';

import styles from '../styles';

import type { OtherVersion } from '../clickable-table-links';

// An achievement's name, with its version in brackets when it has other versions: "Longevity (X360)"
export const nameWithVersion = (name: string, label?: string): string => (label ? `${name} (${label})` : name);

// An achievement's link to its first game's page (children), then its links to the same achievement on the
// walkthrough's other games' pages (a game stack's other versions): "Longevity (X360), (GFWL)", the comma not a link.
// The other versions are kept whole, so a long name wraps within itself
export const NameWithVersions = ({ others, children }: { others?: OtherVersion[]; children: ComponentChildren }) =>
  others?.length ? (
    <>
      {children}
      <span class={styles.manageWalkthroughOtherVersions}>
        {others.map(({ label, game, href }) => (
          <Fragment key={href}>
            {', '}
            <a href={href} title={game}>
              ({label})
            </a>
          </Fragment>
        ))}
      </span>
    </>
  ) : (
    children
  );

interface ManageWalkthroughAchievementRowProps {
  name: string;
  href: string;
  // Its version (with other versions)
  label?: string;
  others?: OtherVersion[];
}

// A row for an achievement the walkthrough doesn't cover yet, so it has no page (c2)
export const ManageWalkthroughAchievementRow = ({
  name,
  href,
  label,
  others
}: ManageWalkthroughAchievementRowProps) => (
  <tr>
    <td class="point" />
    <td class="c1">
      <NameWithVersions others={others}>
        <a class="title" href={href}>
          {nameWithVersion(name, label)}
        </a>
      </NameWithVersions>
    </td>
    <td class="c2" />
    <td class="dlop plain" />
  </tr>
);
