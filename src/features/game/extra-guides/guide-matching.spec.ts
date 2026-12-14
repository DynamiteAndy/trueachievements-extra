import { matchGuide, type GuideAchievement } from './guide-matching';

import type { ImportedGuide } from './imported-guide';

// Age of Empires II's Persian Victory: the game's achievement and its Return of Rome DLC's share the title
describe('game/extra-guides/guide-matching', () => {
  const base: GuideAchievement = {
    id: '287396',
    title: 'Persian Victory',
    description: 'Win a game playing as the Persians.'
  };
  const dlc: GuideAchievement = {
    id: '392907',
    title: 'Persian Victory',
    description: 'Win a game as the Persians in Return of Rome.'
  };
  // Each a different achievement on the site (its own link), as the game's and the DLC's are
  let links = 0;
  const guide = (description?: string, text = '<p>Win as the Persians.</p>'): ImportedGuide => ({
    title: 'Persian Victory',
    href: `https://www.xboxachievements.com/game/age-of-empires-2-definitive-edition/achievement/${(links += 1)}`,
    guide: text,
    ...(description === undefined ? {} : { description })
  });

  test('should match nothing on a page without the title', () => {
    expect(matchGuide([{ ...guide(), title: 'Roman Victory' }], base, {})).toEqual({ kind: 'none' });
    expect(matchGuide(null, base, {})).toEqual({ kind: 'none' });
  });

  // A long achievements list is matched row by row against the same page: its guides are looked up by title, not
  // searched whole for each row
  test("should read a page's titles once, however many achievements it's matched to", () => {
    let reads = 0;
    const counted = (title: string): ImportedGuide =>
      Object.defineProperty({ ...guide(), title: '' }, 'title', {
        get: () => {
          reads += 1;
          return title;
        }
      });
    const guides = [counted('Persian Victory'), counted('Roman Victory'), counted('Greek Victory')];

    [base, dlc, { ...base, id: '1', title: 'Roman Victory' }].forEach((achievement) =>
      matchGuide(guides, achievement, {})
    );

    expect([reads, matchGuide(guides, dlc, {})]).toEqual([3, { kind: 'found', guide: guides[0], picked: false }]);
  });

  test('should match the one guide with the title, whatever its description', () => {
    const only = guide('Something else entirely');

    expect(matchGuide([only], dlc, {})).toEqual({ kind: 'found', guide: only, picked: false });
  });

  // Written as the sites write them: case, spacing and the closing full stop aside
  test('should tell guides sharing the title apart by their descriptions', () => {
    const guides = [
      guide('win a game  playing as the Persians'),
      guide('Win a game as the Persians in Return of Rome.', '')
    ];

    expect(matchGuide(guides, base, {})).toEqual({ kind: 'found', guide: guides[0], picked: false });
    expect(matchGuide(guides, dlc, {})).toEqual({ kind: 'found', guide: guides[1], picked: false });
  });

  test('should leave guides nothing tells apart to choose, each with its place among them', () => {
    const guides = [guide(), guide()];

    expect(matchGuide(guides, base, {})).toEqual({
      kind: 'unsettled',
      candidates: [
        { guide: guides[0], occurrence: 0 },
        { guide: guides[1], occurrence: 1 }
      ]
    });
  });

  test("should match the user's pick, and give the other the one left", () => {
    const guides = [guide(), guide(undefined, '<p>In Return of Rome.</p>')];
    const picks = { [dlc.id]: 1 };

    expect(matchGuide(guides, dlc, picks)).toEqual({ kind: 'found', guide: guides[1], picked: true });
    expect(matchGuide(guides, base, picks)).toEqual({ kind: 'found', guide: guides[0], picked: false });
  });

  test('should leave only the guides not picked for another to choose from, while more than one is left', () => {
    const guides = [guide(), guide(), guide()];

    expect(matchGuide(guides, base, { [dlc.id]: 1 })).toEqual({
      kind: 'unsettled',
      candidates: [
        { guide: guides[0], occurrence: 0 },
        { guide: guides[2], occurrence: 2 }
      ]
    });
  });

  test('should leave nothing to choose where none of the guides sharing the title has a guide', () => {
    expect(matchGuide([guide(undefined, ''), guide(undefined, '')], base, {})).toEqual({ kind: 'none' });
  });

  // Gamertag Nation's Inconceivable! in Gears of War: two members' guides to the one achievement
  test("should match the first of the guides linking the same achievement, the others with it, as one achievement's", () => {
    const first = guide();
    const second = { ...guide(), href: first.href };

    expect(matchGuide([first, second], base, {})).toEqual({
      kind: 'found',
      guide: first,
      picked: false,
      also: [second]
    });
  });

  // A pick for a guide the page no longer has (it was imported again with fewer) is no pick
  test('should ask again where the pick is for a guide the page no longer has', () => {
    const guides = [guide(), guide()];

    expect(matchGuide(guides, base, { [base.id]: 5 }).kind).toBe('unsettled');
  });
});
