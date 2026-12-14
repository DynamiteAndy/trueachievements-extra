import { forgetPickedGuides, pickedGuides, pickGuide, unpickGuide } from './picked-guides';

describe('game/extra-guides/picked-guides', () => {
  const page = 'https://www.xboxachievements.com/game/age-of-empires-2-definitive-edition/guide/';
  const other = 'https://www.xboxachievements.com/game/halo-3/guide/';
  const stored = (): unknown => JSON.parse(String(GM_getValue('extraGuidesPickedGuides', '{}')));

  test('should keep each pick by page, title and achievement, stored and in the signal', () => {
    pickGuide(page, 'Persian Victory', '392907', 1);
    pickGuide(page, 'Persian Victory', '287396', 0);
    pickGuide(other, 'Finish', '1', 0);

    const expected = {
      [page]: { 'Persian Victory': { 392907: 1, 287396: 0 } },
      [other]: { Finish: { 1: 0 } }
    };
    expect([pickedGuides.value, stored()]).toEqual([expected, expected]);
  });

  test('should take a pick back, dropping a title or page left with none', () => {
    pickGuide(page, 'Persian Victory', '392907', 1);
    pickGuide(page, 'Roman Victory', '392909', 0);

    unpickGuide(page, 'Persian Victory', '392907');
    expect(pickedGuides.value).toEqual({ [page]: { 'Roman Victory': { 392909: 0 } } });

    unpickGuide(page, 'Roman Victory', '392909');
    expect([pickedGuides.value, stored()]).toEqual([{}, {}]);
  });

  test("should forget a page's picks, leaving the others", () => {
    pickGuide(page, 'Persian Victory', '392907', 1);
    pickGuide(other, 'Finish', '1', 0);

    forgetPickedGuides(page);

    expect(pickedGuides.value).toEqual({ [other]: { Finish: { 1: 0 } } });
  });
});
