import { setHtml } from '@ta-x-test';

import { guideTabOrder } from '../extra-guides/guide-site-list';
import { getGuideLinks, setGuideLinks } from '../shared';

import { handOverImportedReview } from './imported-reviews';
import { linkReviewPage, loadReviewLinks, unlinkReviewPage } from './review-site-links';
import { reviewSiteList } from './review-site-list';

describe('game/extra-reviews/review-site-links', () => {
  const site = (id: string) => {
    const found = reviewSiteList.find((listed) => listed.id === id);
    if (!found) {
      throw new Error(`no ${id}`);
    }
    return found;
  };
  const playstation = 'gameAchievementsPlaystationTrophiesGuideUrl';
  const mgs2 = 'https://www.playstationtrophies.org/game/metal-gear-solid-2-hd/guide/';
  const mgs3 = 'https://www.playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/guide/';

  beforeEach(() => {
    setHtml('@ta-x-test-views/game-reviews/g-force-user-review.html', {
      url: 'https://www.trueachievements.com/game/GForce/reviews'
    });
  });

  test("should go in Extra Guides' order, so a game's two sections match", () => {
    const sites = reviewSiteList.map(({ id }) => id);

    expect(sites).toEqual(guideTabOrder.filter((id) => sites.some((listed) => listed === id)));
  });

  test('should list the review page of each guide page the game links, with any review read', async () => {
    setGuideLinks(playstation, 'GForce', [mgs2, mgs3]);
    handOverImportedReview('https://www.playstationtrophies.org/game/metal-gear-solid-2-hd/review/', {
      kind: 'not-found',
      readAt: 1
    });

    expect(await loadReviewLinks(site('playstation-trophies'))).toEqual([
      {
        url: 'https://www.playstationtrophies.org/game/metal-gear-solid-2-hd/review/',
        review: { kind: 'not-found', readAt: 1 },
        importing: false
      },
      {
        url: 'https://www.playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/review/',
        review: null,
        importing: false
      }
    ]);
  });

  test("should link a page as the game's guide page, shared with its guides, adding to a site that takes several", () => {
    setGuideLinks(playstation, 'GForce', [mgs2]);

    expect(
      linkReviewPage(
        site('playstation-trophies'),
        'https://www.playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/'
      )
    ).toBe('https://www.playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/review/');
    expect(getGuideLinks(playstation, 'GForce')).toEqual([mgs2, mgs3]);
  });

  test("should replace the link on a site that takes one, and refuse another site's page", () => {
    const xbox = 'gameAchievementsXboxAchievementsGuideUrl';
    setGuideLinks(xbox, 'GForce', ['https://www.xboxachievements.com/game/mgs-hd/guide/']);

    expect(linkReviewPage(site('xbox-achievements'), mgs2)).toBeNull();
    expect(
      linkReviewPage(
        site('xbox-achievements'),
        'https://www.xboxachievements.com/game/metal-gear-solid-hd-collection/review/'
      )
    ).toBe('https://www.xboxachievements.com/game/metal-gear-solid-hd-collection/review/');
    expect(getGuideLinks(xbox, 'GForce')).toEqual([
      'https://www.xboxachievements.com/game/metal-gear-solid-hd-collection/guide/'
    ]);
  });

  test('should unlink the guide page a review page came from, for its guides as well', () => {
    setGuideLinks(playstation, 'GForce', [mgs2, mgs3]);

    unlinkReviewPage(
      site('playstation-trophies'),
      'https://www.playstationtrophies.org/game/metal-gear-solid-2-hd/review/'
    );

    expect(getGuideLinks(playstation, 'GForce')).toEqual([mgs3]);
  });

  describe('the game the links are kept under', () => {
    test('should be the game as the site writes it when the address was typed in another case, as the site serves it', async () => {
      setHtml('@ta-x-test-views/game-reviews/g-force-user-review.html', {
        url: 'https://www.trueachievements.com/game/gforce/reviews'
      });
      setGuideLinks(playstation, 'GForce', [mgs2]);

      expect(await loadReviewLinks(site('playstation-trophies'))).toHaveLength(1);
      linkReviewPage(site('playstation-trophies'), mgs3);
      expect(getGuideLinks(playstation, 'GForce')).toEqual([mgs2, mgs3]);
      expect(getGuideLinks(playstation, 'gforce')).toEqual([]);
    });

    test("should be the game in the address on a page without the game's tabs", () => {
      document.querySelector('#divTabs')?.remove();

      linkReviewPage(site('playstation-trophies'), mgs2);
      expect(getGuideLinks(playstation, 'GForce')).toEqual([mgs2]);
    });
  });
});
