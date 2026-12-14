import { oneLine } from '@ta-x-lib';
import { clickOnEnterOrSpace, Warning } from '@ta-x-ui';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { ComponentChildren, MouseEventHandler } from 'preact';

import { hasContent, type GuideAchievement } from '../guide-matching';
import styles from '../styles';

import type { PageMatch } from '../guide-site-links';
import type { ImportedGuide } from '../imported-guide';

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

// The start of a guide's text, to tell it apart from the others, or what it has instead of any
const excerpt = (guide: ImportedGuide): ComponentChildren => {
  if (!hasContent(guide)) {
    return <em>No guide</em>;
  }

  const template = document.createElement('template');
  template.innerHTML = guide.guide;
  const text = oneLine(template.content);
  if (text.length === 0) {
    return <em>{template.content.querySelector('.lazyYT') ? 'Video only' : 'Pictures only'}</em>;
  }
  return text.length > 140 ? `${text.slice(0, 140).trimEnd()}…` : text;
};

// Which of the guides a button picks, for a screen reader, which hears each button on its own: its place, as guides can
// share a description or have none, then the description
const nameOf = ({ description }: ImportedGuide, index: number, count: number): string =>
  `guide ${index + 1} of ${count}${description ? `: ${description}` : ''}`;

// On an achievement page, in a guide site's tab: where a linked page has several guides sharing the achievement's title
// that nothing tells apart (a game's achievement and its DLC's, where the site gives no description), each to pick as
// this achievement's; picking one leaves the others to the other achievements. A page's only guide with the title, which
// may be another achievement's, is offered to link. Where the user picked, a way to choose again. Nothing where every page settled it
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
              <Warning />{' '}
              {match.candidates.length === 1
                ? `${site} has 1 guide titled ${achievement.title}, and I couldn't tell if it's for this achievement or another with the same title. If it's this one's, link it:`
                : `${site} has ${match.candidates.length} guides titled ${achievement.title}, and I couldn't tell which is this achievement's. Choose it, and the others go to the achievements sharing its title:`}
            </p>
            <ul>
              {match.candidates.map(({ guide, occurrence }, index) => (
                <li key={occurrence}>
                  <p class="small">{guide.description ?? 'No description'}</p>
                  <p>{excerpt(guide)}</p>
                  <a
                    href="#"
                    role="button"
                    aria-label={
                      match.candidates.length === 1
                        ? undefined
                        : `This one, ${nameOf(guide, index, match.candidates.length)}`
                    }
                    onClick={press(url, 'found', () => onPick(url, occurrence))}
                    onKeyDown={clickOnEnterOrSpace}
                  >
                    {match.candidates.length === 1 ? 'Link this guide' : 'This one'}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p key={url} class="small">
            You chose this achievement's {site} guide titled {achievement.title}.{' '}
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
