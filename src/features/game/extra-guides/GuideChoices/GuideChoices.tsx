import { clickOnEnterOrSpace, Warning } from '@ta-x-ui';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { MouseEventHandler } from 'preact';

import styles from '../styles';

import type { GuideAchievement } from '../guide-matching';
import type { PageMatch } from '../guide-site-links';

interface GuideChoicesProps {
  // The guide site's name, e.g. XboxAchievements
  site: string;
  achievement: GuideAchievement;
  // What each of the site's linked pages has for the achievement
  matches: PageMatch[];
  // The user picks a page's guide (its place among those sharing the title), or takes their pick back
  onPick: (url: string, occurrence: number) => void;
  onUnpick: (url: string) => void;
}

// The start of a guide's text, to tell it apart from the others
const excerpt = (html: string): string => {
  const template = document.createElement('template');
  template.innerHTML = html;
  const text = template.content.textContent.replace(/\s+/g, ' ').trim();
  return text.length > 140 ? `${text.slice(0, 140).trimEnd()}…` : text;
};

// On an achievement page, in a guide site's tab: where a linked page has several guides sharing the achievement's title
// that nothing tells apart (a game's achievement and its DLC's, where the site gives no description), each to pick as
// this achievement's; picking one leaves the others to the other achievements. Where the user picked, a way to choose
// again. Nothing where every page settled it
export const GuideChoices = ({ site, achievement, matches, onPick, onUnpick }: GuideChoicesProps) => {
  const shown = matches.filter(({ match }) => match.kind === 'unsettled' || (match.kind === 'found' && match.picked));
  const choicesRef = useRef<HTMLDivElement>(null);
  // A press takes its own button away (a pick shows "Choose again", taking it back shows the guides again): the focus
  // goes to the page's first button once what replaces it shows, not to the page behind
  const pressedRef = useRef<{ url: string; kind: 'found' | 'unsettled' } | null>(null);

  useLayoutEffect(() => {
    const pressed = pressedRef.current;
    const index = shown.findIndex(({ url, match }) => pressed?.url === url && pressed.kind === match.kind);

    if (pressed && index !== -1) {
      pressedRef.current = null;
      choicesRef.current?.children[index].querySelector<HTMLElement>('a[role="button"]')?.focus();
    }
  });

  // Its own handler, not linkAction: a callback passed to it that sets a ref trips lint's react(refs)
  const press =
    (url: string, kind: 'found' | 'unsettled', action: () => void): MouseEventHandler<HTMLElement> =>
    (event) => {
      event.preventDefault();
      event.stopPropagation();
      pressedRef.current = { url, kind };
      action();
    };

  if (shown.length === 0) {
    return null;
  }

  return (
    <div ref={choicesRef} class={styles.guideChoices}>
      {shown.map(({ url, match }) =>
        match.kind === 'unsettled' ? (
          <div key={url} role="group" aria-label={`Choose the ${site} guide for ${achievement.title}`}>
            <p>
              <Warning /> {site} has {match.candidates.length} guides titled {achievement.title}, and I couldn't tell
              which is this achievement's. Choose it, and the others go to the achievements sharing its title:
            </p>
            <ul>
              {match.candidates.map(({ guide, occurrence }) => (
                <li key={occurrence}>
                  <p class="small">{guide.description ?? 'No description'}</p>
                  <p>{guide.guide.length === 0 ? <em>No guide</em> : excerpt(guide.guide)}</p>
                  <a
                    href="#"
                    role="button"
                    onClick={press(url, 'found', () => onPick(url, occurrence))}
                    onKeyDown={clickOnEnterOrSpace}
                  >
                    This one
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p key={url} class="small">
            You chose this achievement's {site} guide among those titled {achievement.title}.{' '}
            <a
              href="#"
              role="button"
              onClick={press(url, 'unsettled', () => onUnpick(url))}
              onKeyDown={clickOnEnterOrSpace}
            >
              Choose again
            </a>
          </p>
        )
      )}
    </div>
  );
};
