import { hasContent, matchGuide, type GuideAchievement } from './guide-matching';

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
    expect(matchGuide([{ ...guide(), title: 'Roman Victory' }], base, {}, [])).toEqual({ kind: 'none' });
    expect(matchGuide(null, base, {}, [])).toEqual({ kind: 'none' });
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
      matchGuide(guides, achievement, {}, [])
    );

    expect([reads, matchGuide(guides, dlc, {}, [])]).toEqual([3, { kind: 'found', guide: guides[0], picked: false }]);
  });

  test('should match the one guide with a title the game has once, whatever its description', () => {
    const only = guide('Something else entirely');

    expect(matchGuide([only], dlc, {}, [])).toEqual({ kind: 'found', guide: only, picked: false });
  });

  // Gamertag Nation's (no description) and PSNProfiles' one Persian Victory guide, which may be either achievement's
  describe('with one guide for a title the game shares', () => {
    const shared = [base, dlc];
    const undescribed = guide();
    const bases = guide(base.description);
    const offered = { kind: 'unsettled', candidates: [{ guide: undescribed, occurrence: 0 }] };

    test("should match it to the achievement whose description it has, and show nothing on the other's", () => {
      expect(matchGuide([bases], base, {}, shared)).toEqual({ kind: 'found', guide: bases, picked: false });
      expect(matchGuide([bases], dlc, {}, shared)).toEqual({ kind: 'none' });
    });

    test('should offer it to both where it has no description, or one that is neither', () => {
      const neither = guide('Win as the Persians, somehow.');

      expect(matchGuide([undescribed], base, {}, shared)).toEqual(offered);
      expect(matchGuide([undescribed], dlc, {}, shared)).toEqual(offered);
      expect(matchGuide([neither], base, {}, shared).kind).toBe('unsettled');
      // Nor does having none go with having none
      const blank = { ...base, description: '' };
      expect(matchGuide([undescribed], blank, {}, [blank, dlc])).toEqual(offered);
    });

    test('should offer it to both where they share the description too', () => {
      const twins = [base, { ...dlc, description: base.description }];

      expect(twins.map((each) => matchGuide([bases], each, {}, twins).kind)).toEqual(['unsettled', 'unsettled']);
    });

    test('should show nothing where it fits two others, not this one', () => {
      const others = [
        { ...dlc, description: 'Win a race' },
        { ...dlc, id: '3', description: 'Win a race' }
      ];

      expect(matchGuide([guide('Won a race.')], base, {}, [base, ...others])).toEqual({ kind: 'none' });
    });

    test("should match it whatever its description where the game's shared titles are others", () => {
      const roman = [base, dlc].map((each) => ({ ...each, title: 'Roman Victory' }));

      expect(matchGuide([undescribed], { ...base, id: '1' }, {}, roman).kind).toBe('found');
    });

    test('should match it where the user linked it, and stop offering it to the other', () => {
      const picks = { [dlc.id]: 0 };

      expect(matchGuide([undescribed], dlc, picks, shared)).toEqual({
        kind: 'found',
        guide: undescribed,
        picked: true
      });
      expect(matchGuide([undescribed], base, picks, shared)).toEqual({ kind: 'none' });
    });

    test('should not offer one with nothing to show', () => {
      expect(matchGuide([guide(undefined, '')], base, {}, shared)).toEqual({ kind: 'none' });
    });

    test('should match only by its own description while the titles are read, offering the rest once they can not be', () => {
      expect(matchGuide([bases], base, {}, 'reading').kind).toBe('found');
      expect(matchGuide([undescribed], base, {}, 'reading')).toEqual({ kind: 'none' });
      expect(matchGuide([bases], base, {}, 'unread').kind).toBe('found');
      expect(matchGuide([undescribed], base, {}, 'unread')).toEqual(offered);
    });
  });

  // An achievement has one description until it's won and another for after. Either can be on either side: the site's
  // list has the second for what the viewer has won, and XboxAchievements for some of a game's guides, won or not
  describe("with an achievement's other description", () => {
    test.each([
      { before: 'Win a game playing as the Poles.', after: 'Won a game playing as the Poles.' },
      { before: 'Find all the cats on page 4.', after: "You've found all the cats on page 4!" },
      { before: 'Complete the jigsaw puzzle on page 4.', after: 'You completed the jigsaw puzzle on page 4.' },
      { before: 'Tell Japp about the second crime.', after: 'Have told Japp about the second crime.' },
      { before: 'Enter the dinner room.', after: 'Had entered the dinner room' },
      { before: 'Finish Carlita\u2019s level.', after: "Finished Carlita's level." }
    ])('should match "$before" and "$after", whichever the guide has', ({ before, after }) => {
      [
        [before, after],
        [after, before]
      ].forEach(([ours, theirs]) => {
        const achievement = { ...base, description: ours };
        const shared = [achievement, dlc];
        const its = guide(theirs);
        const found = { kind: 'found', guide: its, picked: false };

        // The page's only guide with the title, then one of two
        expect(matchGuide([its], achievement, {}, shared)).toEqual(found);
        expect(matchGuide([its], dlc, {}, shared)).toEqual({ kind: 'none' });
        expect(matchGuide([guide(dlc.description), its], achievement, {}, shared)).toEqual(found);
        expect(matchGuide([its], achievement, {}, 'unread')).toEqual(found);
      });
    });

    // Two achievements of one game (Palworld's, Command & Conquer 3's and Palia's), or the same but for a number
    test.each([
      { ours: 'Mutate a Pal for the first time', theirs: 'Awaken a Pal for the first time' },
      { ours: 'GDI Campaign Finished with Gold medal', theirs: 'Nod Campaign Finished with Gold medal' },
      { ours: 'Reach Fishing Level 10.', theirs: 'Reach Foraging Level 10.' },
      { ours: '10 wins as the Persians', theirs: '100 wins as the Persians' },
      { ours: 'Win 10 games', theirs: 'Won 100 games' }
    ])('should not take "$theirs" for "$ours"', ({ ours, theirs }) => {
      const achievement = { ...base, description: ours };

      expect(matchGuide([guide(theirs)], achievement, {}, [achievement, dlc]).kind).toBe('unsettled');
    });

    // Two with one description, the first of them won: the guide has the other's very words, and may be either's
    test('should ask where a guide fits both, though only one has its very words', () => {
      const won = { ...base, description: 'Jumped inside the converter while activating it' };
      const other = { ...dlc, description: 'Jump inside the converter while activating it' };
      const kinds = [won, other].map((each) => matchGuide([guide(other.description)], each, {}, [won, other]).kind);

      expect(kinds).toEqual(['unsettled', 'unsettled']);
    });

    test('should ask where two guides fit it', () => {
      const race = { ...base, description: 'Win a race' };

      expect(matchGuide([guide('Won a race.'), guide('Won a race')], race, {}, []).kind).toBe('unsettled');
    });
  });

  // Area 86's two Inside the Converter have the same description too, and are worth 150 and 115
  describe('with what the achievement is worth', () => {
    const description = 'Jump inside the converter while activating it';
    const first: GuideAchievement = { ...base, description, gamerscore: 150 };
    const second: GuideAchievement = { ...dlc, description, gamerscore: 115 };
    const twins = [first, second];
    const worth = (gamerscore: number, its = description): ImportedGuide => ({ ...guide(its), gamerscore });
    const found = (its: ImportedGuide) => ({ kind: 'found', guide: its, picked: false });

    test("should match the one guide by it where both have its description, and show nothing on the other's", () => {
      const its = worth(150);

      expect(twins.map((each) => matchGuide([its], each, {}, twins))).toEqual([found(its), { kind: 'none' }]);
    });

    test('should match each of two guides by it', () => {
      const guides = [worth(115), worth(150)];

      expect(twins.map((each) => matchGuide(guides, each, {}, twins))).toEqual([found(guides[1]), found(guides[0])]);
    });

    test('should match by it with one of them won, whose description is worded as done', () => {
      const won = { ...first, description: 'Jumped inside the converter while activating it' };
      const its = worth(150);

      expect([won, second].map((each) => matchGuide([its], each, {}, [won, second]))).toEqual([
        found(its),
        { kind: 'none' }
      ]);
    });

    // A guide page for another version of the game can give it another: Grand Theft Auto V's Multi-Disciplined is worth
    // 30 on XboxAchievements' and 20 here
    test('should go by the description first', () => {
      const ours = { ...base, gamerscore: 20 };
      const other = { ...dlc, gamerscore: 30 };
      const guides = [worth(30, base.description), worth(20, dlc.description)];

      expect(matchGuide([guides[0]], ours, {}, [ours, other])).toEqual(found(guides[0]));
      expect(matchGuide([guides[0]], other, {}, [ours, other])).toEqual({ kind: 'none' });
      expect(matchGuide(guides, ours, {}, [ours, other])).toEqual(found(guides[0]));
    });

    test('should ask where neither is worth what the guide says, or both are', () => {
      const same = [first, { ...second, gamerscore: 150 }];

      expect(twins.map((each) => matchGuide([worth(5)], each, {}, twins).kind)).toEqual(['unsettled', 'unsettled']);
      expect(same.map((each) => matchGuide([worth(150)], each, {}, same).kind)).toEqual(['unsettled', 'unsettled']);
      // Nor does having none go with having none
      expect(matchGuide([guide(), worth(5)], { ...base, description: '' }, {}, []).kind).toBe('unsettled');
    });

    // Its description before and after it's won can have nothing in common
    describe('and a description that is neither', () => {
      const its = worth(150, 'Magical and practical.');
      const others = worth(115, 'Practical and magical.');

      test('should match by it, one guide or two', () => {
        expect(twins.map((each) => matchGuide([its], each, {}, twins))).toEqual([found(its), { kind: 'none' }]);
        expect(twins.map((each) => matchGuide([others, its], each, {}, twins))).toEqual([found(its), found(others)]);
      });

      test("should ask once the titles can't be read, and not while they are, as another may be worth the same", () => {
        [[its], [others, its]].forEach((guides) => {
          expect(matchGuide(guides, first, {}, 'reading')).toEqual({ kind: 'none' });
          expect(matchGuide(guides, first, {}, 'unread').kind).toBe('unsettled');
        });
      });

      // The user is asked only while the titles can't be read: once they can be, whose it is goes first
      test('should give it to the one it fits, over one the user linked before the titles were read', () => {
        const picks = { [second.id]: 0 };

        expect(matchGuide([its], second, picks, 'unread')).toEqual({ ...found(its), picked: true });
        expect(twins.map((each) => matchGuide([its], each, picks, twins))).toEqual([found(its), { kind: 'none' }]);
      });

      test('should ask where a third achievement with the title is worth the same', () => {
        const third = { ...first, id: '3', description: 'Shut the converter down' };

        expect(matchGuide([others, its], first, {}, [...twins, third]).kind).toBe('unsettled');
      });
    });
  });

  // Written as the sites write them: case, spacing and the closing full stop aside
  test('should tell guides sharing the title apart by their descriptions', () => {
    const guides = [
      guide('win a game  playing as the Persians'),
      guide('Win a game as the Persians in Return of Rome.', '')
    ];

    expect(matchGuide(guides, base, {}, [])).toEqual({ kind: 'found', guide: guides[0], picked: false });
    expect(matchGuide(guides, dlc, {}, [])).toEqual({ kind: 'found', guide: guides[1], picked: false });
  });

  test('should leave guides nothing tells apart to choose, each with its place among them', () => {
    const guides = [guide(), guide()];

    expect(matchGuide(guides, base, {}, [])).toEqual({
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

    expect(matchGuide(guides, dlc, picks, [])).toEqual({ kind: 'found', guide: guides[1], picked: true });
    expect(matchGuide(guides, base, picks, [])).toEqual({ kind: 'found', guide: guides[0], picked: false });
  });

  test('should leave only the guides not picked for another to choose from, while more than one is left', () => {
    const guides = [guide(), guide(), guide()];

    expect(matchGuide(guides, base, { [dlc.id]: 1 }, [])).toEqual({
      kind: 'unsettled',
      candidates: [
        { guide: guides[0], occurrence: 0 },
        { guide: guides[2], occurrence: 2 }
      ]
    });
  });

  test('should leave nothing to choose where none of the guides sharing the title has a guide', () => {
    expect(matchGuide([guide(undefined, ''), guide(undefined, '')], base, {}, [])).toEqual({ kind: 'none' });
  });

  // Gamertag Nation's Inconceivable! in Gears of War: two members' guides to the one achievement
  test("should match the first of the guides linking the same achievement, the others with it, as one achievement's", () => {
    const first = guide();
    const second = { ...guide(), href: first.href };

    expect(matchGuide([first, second], base, {}, [])).toEqual({
      kind: 'found',
      guide: first,
      picked: false,
      also: [second]
    });
  });

  // A member's post can have nothing to show: one that was only a video whose address is broken
  test('should match the first of them with something to show, for an achievement alone in its title or not', () => {
    const empty = guide(undefined, '');
    const shown = { ...guide(), href: empty.href };
    const another = guide(undefined, '');

    expect(matchGuide([empty, shown], base, {}, [])).toEqual({
      kind: 'found',
      guide: shown,
      picked: false,
      also: [empty]
    });
    expect(matchGuide([empty, shown, another], base, {}, [])).toEqual({
      kind: 'unsettled',
      candidates: [
        { guide: shown, occurrence: 0 },
        { guide: another, occurrence: 1 }
      ]
    });
  });

  // A pick for a guide the page no longer has (it was imported again with fewer) is no pick
  test('should ask again where the pick is for a guide the page no longer has', () => {
    const guides = [guide(), guide()];

    expect(matchGuide(guides, base, { [base.id]: 5 }, []).kind).toBe('unsettled');
  });

  // A guide's text as the cleaner leaves it
  test.each([
    { name: 'text', text: '<p>Win as the Persians.</p>', content: true },
    { name: 'text in no tag', text: 'Win as the Persians.', content: true },
    { name: 'text after a space', text: '<p>&nbsp; Win as the Persians.</p>', content: true },
    { name: 'a picture alone', text: '<p><img src="https://www.gamertagnation.com/persians.png"></p>', content: true },
    { name: 'a video alone', text: '<div class="lazyYT" data-youtube-id="0okQ-Sfiugk"></div>', content: true },
    { name: 'nothing', text: '', content: false },
    { name: 'tags with nothing in them', text: '<div>\n<div><div></div><br></div></div>', content: false },
    { name: 'spaces alone', text: '<p>&nbsp;</p><p>\u00a0 &nbsp;&nbsp;</p>', content: false }
  ])('should count a guide as one to show only with something in it: $name', ({ text, content }) => {
    expect(hasContent(guide(undefined, text))).toBe(content);
  });
});
