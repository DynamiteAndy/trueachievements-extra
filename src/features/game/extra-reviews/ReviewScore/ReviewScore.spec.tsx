import { find, mountInPage } from '@ta-x-test';

import { ReviewScore } from './ReviewScore';

describe('game/extra-reviews/ReviewScore', () => {
  // Mounted, as the feature does: rendering to a string would also accept camelCase attributes that SVG ignores
  const ring = (text: string, share: number): HTMLElement =>
    find('div.review-score', mountInPage(<ReviewScore score={{ text, share }} />).container);

  test.each([
    // As TrueAchievements' own 6 / 10 ring
    { text: '6 / 10', share: 0.6, offset: '100.531', font: '20px' },
    { text: '100%', share: 1, offset: '0', font: '20px' },
    // Smaller, clear of the ring
    { text: '4.96 / 5', share: 0.992, offset: '2.011', font: '16px' },
    { text: '5%', share: 0.05, offset: '238.761', font: '20px' }
  ])("should show $text in the site's review ring at $font, filled by its share", ({ text, share, offset, font }) => {
    const score = ring(text, share);
    const [track, fill] = [...score.querySelectorAll('svg.progress-ring > circle')];

    expect(find('svg.progress-ring > text', score).textContent).toBe(text);
    expect(find<SVGTextElement>('svg.progress-ring > text', score).style.fontSize).toBe(font);
    expect([track.getAttribute('stroke'), track.getAttribute('stroke-width')]).toEqual(['#eee', '8']);
    expect([
      fill.getAttribute('stroke'),
      fill.getAttribute('stroke-dasharray'),
      fill.getAttribute('stroke-dashoffset')
    ]).toEqual(['#c1f800', '251.3274', offset]);
    expect(find('svg', score).getAttribute('aria-label')).toBe(text);
  });
});
