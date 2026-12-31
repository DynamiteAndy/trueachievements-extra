import { find } from '@ta-x-test';
import { useLayoutEffect, useState } from 'preact/hooks';
import { act } from 'preact/test-utils';

import { portalPlace } from './mount';
import * as detached from './mount-detached';
import { sharedRootOf } from './shared-root';

describe('page/shared-root', () => {
  const rendered = vi.fn();
  const Label = ({ text }: { text: string }) => {
    rendered(text);
    return <b>{text}</b>;
  };
  const placed = (text: string, cell = '#cell') => ({
    key: text,
    part: <Label text={text} />,
    place: portalPlace(find(cell))
  });
  const owner = () => sharedRootOf(find('table'));
  const labels = () => [...document.querySelectorAll('b')].map(({ textContent }) => textContent);

  beforeEach(() => {
    rendered.mockClear();
    document.body.innerHTML =
      '<table class="sale"><tr><td id="cell"></td><td id="price"></td></tr></table>' +
      '<table class="sale"><tr><td id="other"></td></tr></table><p id="outside"></p>';
  });

  test('should be one for each element, the same whoever asks', () => {
    const [first, second] = document.querySelectorAll('table');

    expect(sharedRootOf(first)).toBe(sharedRootOf(first));
    expect(sharedRootOf(second)).not.toBe(sharedRootOf(first));
  });

  test('should show what every feature adds from one root, rendering only the parts of the one that changed', () => {
    const mountRoot = vi.spyOn(detached, 'mountDetached');
    owner()
      .partsOf('labels')
      .show([placed('label')]);
    rendered.mockClear();

    owner()
      .partsOf('buttons')
      .show([placed('button', '#price')]);

    expect(labels()).toEqual(['label', 'button']);
    expect(mountRoot).toHaveBeenCalledOnce();
    expect(rendered.mock.calls).toEqual([['button']]);
  });

  test("should take off one feature's parts and leave another's, and show again after the last goes", () => {
    const names = owner().partsOf('labels');
    const buttons = owner().partsOf('buttons');
    names.show([placed('label')]);
    buttons.show([placed('button', '#price')]);

    names.show([]);
    expect(labels()).toEqual(['button']);

    buttons.show([]);
    expect(labels()).toEqual([]);

    names.show([placed('again')]);
    expect(labels()).toEqual(['again']);
  });

  test("should keep a feature's state when the one added before it goes", () => {
    const Toggle = () => {
      const [open, setOpen] = useState(true);
      return (
        <button type="button" onClick={() => setOpen(!open)}>
          {open ? 'open' : 'closed'}
        </button>
      );
    };
    const names = owner().partsOf('labels');
    names.show([placed('label')]);
    owner()
      .partsOf('toggles')
      .show([{ key: 'toggle', part: <Toggle />, place: portalPlace(find('#price')) }]);
    void act(() => find('button').click());
    expect(find('button').textContent).toBe('closed');

    names.show([]);

    expect(find('button').textContent).toBe('closed');
  });

  test("should show a feature's controller beside another's parts, and unmount only it", () => {
    const stopped = vi.fn();
    const Controller = () => {
      useLayoutEffect(() => stopped, []);
      return null;
    };
    const slot = owner().slotOf('controller');
    owner()
      .partsOf('labels')
      .show([placed('label')]);
    slot.show(<Controller />);
    expect(stopped).not.toHaveBeenCalled();

    slot.show(null);

    expect(stopped).toHaveBeenCalledOnce();
    expect(labels()).toEqual(['label']);
  });
});
