import { anyHeaderPanelOpen, closeHeaderPanels, headerPanelSignal, toggleHeaderPanel } from './header-panel-open';

describe('all-pages/shared/header-panel/header-panel-open', () => {
  test('should start shut, then open and close', () => {
    const panel = headerPanelSignal();
    expect(panel.value).toBe(false);

    toggleHeaderPanel(panel);
    expect(panel.value).toBe(true);
    expect(anyHeaderPanelOpen()).toBe(true);

    toggleHeaderPanel(panel);
    expect(panel.value).toBe(false);
    expect(anyHeaderPanelOpen()).toBe(false);
  });

  test('should close the panel open when another opens', () => {
    const [first, second] = [headerPanelSignal(), headerPanelSignal()];

    toggleHeaderPanel(first);
    toggleHeaderPanel(second);

    expect([first.value, second.value]).toEqual([false, true]);
  });

  test('should close whichever is open', () => {
    const panel = headerPanelSignal();
    panel.value = true;

    closeHeaderPanels();

    expect(panel.value).toBe(false);
  });
});
