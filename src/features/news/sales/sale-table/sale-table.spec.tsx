import * as page from '@ta-x-page';
import { find, required } from '@ta-x-test';

import { saleTableOf } from './sale-table';

describe('news/sales/sale-table', () => {
  const rendered = vi.fn();
  const Label = ({ text }: { text: string }) => {
    rendered(text);
    return <b>{text}</b>;
  };
  const placed = (text: string, cell = '#cell') => ({
    key: text,
    part: <Label text={text} />,
    place: page.portalPlace(find(cell))
  });
  const tableOf = (selector: string) => required(saleTableOf(find(selector)));
  const labels = () => [...document.querySelectorAll('b')].map(({ textContent }) => textContent);

  beforeEach(() => {
    rendered.mockClear();
    document.body.innerHTML =
      '<table class="sale"><tr><td id="cell"></td><td id="price"></td></tr></table>' +
      '<table class="sale"><tr><td id="other"></td></tr></table><p id="outside"></p>';
  });

  test('should be one for each sale table, and none outside one', () => {
    expect(tableOf('#cell')).toBe(tableOf('#price'));
    expect(tableOf('#other')).not.toBe(tableOf('#cell'));
    expect(saleTableOf(find('#outside'))).toBeNull();
  });

  test('should show what every feature adds from one root, rendering only the parts of the one that changed', () => {
    const mountRoot = vi.spyOn(page, 'mountDetached');
    tableOf('#cell')
      .partsOf('labels')
      .show([placed('label')]);
    rendered.mockClear();

    tableOf('#price')
      .partsOf('buttons')
      .show([placed('button', '#price')]);

    expect(labels()).toEqual(['label', 'button']);
    expect(mountRoot).toHaveBeenCalledOnce();
    expect(rendered.mock.calls).toEqual([['button']]);
  });

  test("should take off one feature's parts and leave another's, and show again after the last goes", () => {
    const names = tableOf('#cell').partsOf('labels');
    const buttons = tableOf('#cell').partsOf('buttons');
    names.show([placed('label')]);
    buttons.show([placed('button', '#price')]);

    names.show([]);
    expect(labels()).toEqual(['button']);

    buttons.show([]);
    expect(labels()).toEqual([]);

    names.show([placed('again')]);
    expect(labels()).toEqual(['again']);
  });
});
