import { toInt } from '@ta-x-lib';

import { copiedHref, copiedHtml, withoutSessionId } from '../shared';

import type { ImportedGuide } from './imported-guide';

// A number as the sites write a count (28, or (17)), or 0 for none
const count = (element: Element | null): number =>
  Number.parseInt(element?.textContent.replace(/[^0-9]/g, '') ?? '', 10) || 0;

// An element's text as one line, or undefined for none
const text = (element: Element | null | undefined): string | undefined =>
  element?.textContent.replace(/\s+/g, ' ').trim() || undefined;

// Every achievement's guide on a Resero Network (XboxAchievements, PlaystationTrophies) game guide page, each with the
// page's author (its Author section, which names them without a link) and its comment count (a link to the
// achievement's page, where they are, once it has comments)
export const getReseroGuides = (guideDocument: Document, guideUrl: string): ImportedGuide[] => {
  const authorSection = [...guideDocument.querySelectorAll('.section__header')].find(
    (header) => header.textContent.trim() === 'Author'
  )?.parentElement;
  const author = authorSection?.querySelector('.users__text span')?.textContent.trim();

  return [...guideDocument.querySelectorAll('.achilist .achilist__guide')].map((item) => {
    const link = item.querySelector('.achilist__header a');
    const description = text(item.querySelector('.achilist__data > p'));
    // A picture of the trophy's type on PlaystationTrophies
    const gamerscore = toInt(item.querySelector('.achilist__value-numb')?.textContent);

    return {
      title: item.querySelector('.achilist__title')?.textContent.trim() ?? '',
      ...(description ? { description } : {}),
      ...(gamerscore === null ? {} : { gamerscore }),
      href: copiedHref(link, guideUrl, guideUrl),
      guide: [...item.querySelectorAll('.text_res')].map((part) => copiedHtml(part, guideUrl)).join('<br>'),
      ...(author ? { author } : {}),
      // Where the guide shows its comments' icon: the count beside it, a link once there are any
      ...(item.querySelector('.achilist__icons .icon-comments')
        ? { comments: count(item.querySelector('.achilist__icons a.c_site')) }
        : {})
    };
  });
};

// Every trophy's guide in a PSNProfiles trophy guide, each with the guide's authors and their profiles (its byline: "By
// one, another and a third"). Each trophy has a section of its own (its name heading it, linking its trophy page),
// among the guide's others (its overview, roadmap and tips), which aren't any one trophy's. A trophy the roadmap covers
// has no text, so no guide
export const getPsnProfilesGuides = (guideDocument: Document, guideUrl: string): ImportedGuide[] => {
  const [author, ...coAuthors] = [...guideDocument.querySelectorAll('.guide-info .title-author a')].map((member) => ({
    name: member.textContent.trim(),
    href: copiedHref(member, guideUrl, guideUrl)
  }));

  return [...guideDocument.querySelectorAll('#sections > .section-holder > div[id]')].flatMap((section) => {
    const link = section.querySelector(':scope > .section-holder a.title');
    const guide = section.querySelector('.section-original .fr-view.guide');

    if (!link || !guide) {
      return [];
    }

    // The trophy's description follows its name, in the same cell
    const cell = link.parentElement?.cloneNode(true) as Element | undefined;
    cell?.querySelector('a.title')?.remove();
    const description = text(cell);

    return {
      title: link.textContent.trim(),
      ...(description ? { description } : {}),
      href: copiedHref(link, guideUrl, guideUrl),
      guide: copiedHtml(guide, guideUrl),
      ...(author ? { author: author.name, authorHref: author.href } : {}),
      ...(coAuthors.length > 0 ? { coAuthors } : {})
    };
  });
};

// Every achievement's guide on a Gamertag Nation game guides page. Each is a member's post: the achievement's link,
// then the guide as loose text (with line breaks and button images). The page sets a <base> at the site root, which
// its relative links resolve against.
export const getGamertagNationGuides = (guideDocument: Document, guideUrl: string): ImportedGuide[] => {
  const baseUrl = guideDocument.querySelector('base')?.getAttribute('href') ?? guideUrl;

  return [...guideDocument.querySelectorAll('.content li[id^="guide-"]')].flatMap((item) => {
    const post = item.querySelector('.user-feed-addon');
    if (!post) {
      return [];
    }

    const addon = post.cloneNode(true) as Element;
    const link = addon.querySelector('.user-feed-text a');

    // The achievement's link heads the post, and the site's hidden "Thanks!" notice for reporting it follows
    addon.querySelector('.user-feed-text')?.remove();
    addon.querySelector('.alert')?.remove();
    // An edited guide's "Updated <date>" note, and the line under it, which aren't the guide
    const updated = addon.querySelector(':scope > em:has(> .fa-circle-info)');
    if (updated?.nextElementSibling?.matches('hr')) {
      updated.nextElementSibling.remove();
    }
    updated?.remove();

    const member = item.querySelector('a.name');
    const actions = item.querySelector('.comment-actions');

    return {
      title: link?.textContent.trim() ?? '',
      href: copiedHref(link, baseUrl, guideUrl),
      guide: copiedHtml(addon, baseUrl),
      // The member who posted it, and their profile
      ...(member
        ? { author: member.textContent.trim(), authorHref: withoutSessionId(copiedHref(member, baseUrl, guideUrl)) }
        : {}),
      // Its helpful and not helpful votes (the site's guides have no comments)
      ...(actions
        ? {
            votes: {
              up: count(actions.querySelector('.comment-actions-up .count')),
              down: count(actions.querySelector('.comment-actions-down .count'))
            }
          }
        : {})
    };
  });
};
