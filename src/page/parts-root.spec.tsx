import { find } from '@ta-x-test';

import { portalPlace } from './mount';
import * as detached from './mount-detached';
import { partsRoot } from './parts-root';

describe('partsRoot', () => {
  const rendered = vi.fn();
  const Label = ({ text }: { text: string }) => {
    rendered(text);
    return <b>{text}</b>;
  };
  const placed = (id: string) => ({ key: id, part: <Label text={id} />, place: portalPlace(find(`#${id}`)) });

  beforeEach(() => {
    rendered.mockClear();
    document.body.innerHTML = '<p id="A"></p><p id="B"></p>';
  });

  test('should place every part from one root, and take them all off', () => {
    const mountRoot = vi.spyOn(detached, 'mountDetached');
    const root = partsRoot();

    root.show([placed('A'), placed('B')]);
    expect(document.body.innerHTML).toBe('<p id="A"><b>A</b></p><p id="B"><b>B</b></p>');
    expect(mountRoot).toHaveBeenCalledOnce();

    root.show([]);
    expect(document.body.innerHTML).toBe('<p id="A"></p><p id="B"></p>');
  });

  test("should render only the parts that are new, and take off one that's no longer given", () => {
    const root = partsRoot();
    const [a, b] = [placed('A'), placed('B')];
    root.show([a]);
    rendered.mockClear();

    root.show([a, b]);
    expect(rendered.mock.calls).toEqual([['B']]);

    root.show([b]);
    expect(document.body.innerHTML).toBe('<p id="A"></p><p id="B"><b>B</b></p>');
    expect(rendered).toHaveBeenCalledOnce();
  });
});
