import { logger } from '@ta-x-lib';
import { find, tick } from '@ta-x-test';

import type { MockInstance } from 'vitest';

import { mutationObserver } from './mutation-observer';

describe('MutationObserverService', () => {
  // Whether the shared observer was left disconnected: disconnected after it last started observing
  const leftDisconnected = (observe: MockInstance, disconnect: MockInstance): boolean =>
    (disconnect.mock.invocationCallOrder.at(-1) ?? 0) > (observe.mock.invocationCallOrder.at(-1) ?? 0);

  test('onElementAdded fires when a matching node is added to the DOM', async () => {
    const found: HTMLElement[] = [];
    mutationObserver.onElementAdded('.target', (el) => {
      found.push(el);
    });

    const el = document.createElement('div');
    el.className = 'target';
    document.body.appendChild(el);

    await tick();

    expect(found).toEqual([el]);
  });

  test('onElementAdded reports the matches inside an added element that matches itself', async () => {
    const found: string[] = [];
    mutationObserver.onElementAdded('li', (el) => {
      found.push(el.id);
    });

    const outer = document.createElement('li');
    outer.id = 'outer';
    outer.innerHTML = '<ul><li id="inner"></li></ul>';
    document.body.appendChild(outer);

    await tick();

    expect(found).toEqual(['outer', 'inner']);
  });

  test('onElementAdded matches every descendant when several arrive in one batch', async () => {
    const found: string[] = [];
    mutationObserver.onElementAdded('.target', (el) => {
      found.push(el.id);
    });

    const wrapper = document.createElement('div');
    wrapper.innerHTML =
      '<span class="target" id="a"></span><span class="target" id="b"></span><span class="target" id="c"></span>';
    document.body.appendChild(wrapper);

    await tick();

    // By id: toEqual takes elements that look alike as equal (writing-specs.md, "Exact checks")
    expect(found).toEqual(['a', 'b', 'c']);
  });

  test('onElementAdded stops part-way through its matches once unregistered', async () => {
    const callback = vi.fn(() => unregister());
    const unregister = mutationObserver.onElementAdded('.target', callback);

    document.body.insertAdjacentHTML('beforeend', '<div><p class="target"></p><p class="target"></p></div>');
    await tick();

    expect(callback).toHaveBeenCalledOnce();
  });

  describe('onElementFound', () => {
    test('should fire once, with the first of several matches', async () => {
      const callback = vi.fn();
      mutationObserver.onElementFound('.target', callback);

      document.body.insertAdjacentHTML('beforeend', '<div><p class="target"></p><p class="target"></p></div>');
      await tick();
      document.body.insertAdjacentHTML('beforeend', '<p class="target"></p>');
      await tick();

      expect(callback).toHaveBeenCalledExactlyOnceWith(document.querySelector('.target'));
    });

    test('should only look inside its root', async () => {
      document.body.innerHTML = '<div id="scoped"></div>';
      const scoped = find('#scoped');
      const callback = vi.fn();
      mutationObserver.onElementFound('.target', callback, scoped);

      document.body.insertAdjacentHTML('beforeend', '<p class="target"></p>');
      await tick();
      expect(callback).not.toHaveBeenCalled();

      scoped.innerHTML = '<p class="target"></p>';
      await tick();
      expect(callback).toHaveBeenCalledExactlyOnceWith(find('.target', scoped));
    });

    test('should find an element added before something else is removed in the same batch', async () => {
      document.body.innerHTML = '<p id="other"></p>';
      const callback = vi.fn();
      mutationObserver.onElementFound('.target', callback);

      document.body.insertAdjacentHTML('beforeend', '<p class="target"></p>');
      find('#other').remove();
      await tick();

      expect(callback).toHaveBeenCalledExactlyOnceWith(find('.target'));
    });

    test('should ask its root once for a batch, however many elements it added', async () => {
      const root = document.createElement('div');
      document.body.append(root);
      const matches = vi.spyOn(Element.prototype, 'matches');
      const ask = vi.spyOn(root, 'querySelector');
      mutationObserver.onElementFound('.target', () => {}, root);

      for (let i = 0; i < 50; i++) {
        root.append(document.createElement('p'));
      }
      await tick();

      expect(ask).toHaveBeenCalledOnce();
      expect(matches).not.toHaveBeenCalled();
    });

    test('should not fire once unregistered or stopped, leaving the observer disconnected', async () => {
      const observe = vi.spyOn(MutationObserver.prototype, 'observe');
      const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
      const callback = vi.fn();

      mutationObserver.onElementFound('.target', callback)();
      expect(observe).toHaveBeenCalledOnce();
      expect(leftDisconnected(observe, disconnect)).toBe(true);

      mutationObserver.onElementFound('.target', callback);
      mutationObserver.stop();
      // Observing again for something else mustn't bring the stopped one back
      mutationObserver.onElementAdded('.other', () => {});

      document.body.insertAdjacentHTML('beforeend', '<p class="target"></p>');
      await tick();

      expect(callback).not.toHaveBeenCalled();
    });

    test('should also find an element for a wait started from a callback', async () => {
      const callback = vi.fn();
      mutationObserver.onElementFound('.first', () => {
        mutationObserver.onElementFound('.second', callback);
      });

      document.body.insertAdjacentHTML('beforeend', '<p class="first"></p><p class="second"></p>');
      await tick();

      expect(callback).toHaveBeenCalledOnce();
    });
  });

  test('a matcher registered from a callback also sees the rest of that batch', async () => {
    // The matchers are kept in a Set gone through as it changes
    const found: string[] = [];
    mutationObserver.onElementAdded('.first', () => {
      mutationObserver.onElementAdded('.second', (el) => {
        found.push(el.className);
      });
    });

    document.body.insertAdjacentHTML('beforeend', '<div class="first"></div><div class="second"></div>');
    await tick();

    expect(found).toEqual(['second']);
  });

  test("stopped from an attribute callback, that element's other matchers don't fire", async () => {
    const el = document.createElement('div');
    document.body.append(el);
    const second = vi.fn();
    mutationObserver.onAttributeChange(el, ['data-a'], () => mutationObserver.stop());
    mutationObserver.onAttributeChange(el, ['data-a'], second);

    el.setAttribute('data-a', '1');
    await tick();

    expect(second).not.toHaveBeenCalled();
  });

  test('onElementAdded respects a scoped root, ignoring matches outside it', async () => {
    const scoped = document.createElement('div');
    document.body.appendChild(scoped);
    const outside = document.createElement('div');
    document.body.appendChild(outside);

    const found: HTMLElement[] = [];
    mutationObserver.onElementAdded(
      '.target',
      (el) => {
        found.push(el);
      },
      { root: scoped }
    );

    const inScope = document.createElement('div');
    inScope.className = 'target';
    scoped.appendChild(inScope);

    const outOfScope = document.createElement('div');
    outOfScope.className = 'target';
    outside.appendChild(outOfScope);

    await tick();

    expect(found).toEqual([inScope]);
  });

  describe('what the observer watches', () => {
    const observed = (observe: { mock: { calls: unknown[][] } }) => observe.mock.calls.at(-1)?.[1];

    test('should watch child lists only while there are only element matchers', () => {
      const observe = vi.spyOn(MutationObserver.prototype, 'observe');

      mutationObserver.onElementAdded('.target', () => {});

      expect(observed(observe)).toEqual({ childList: true, subtree: true });
    });

    test('should watch only the attributes its matchers name, together', () => {
      const observe = vi.spyOn(MutationObserver.prototype, 'observe');

      mutationObserver.onAttributeChange(document.documentElement, ['class'], () => {});
      const unregister = mutationObserver.onAttributeChange(document.body, ['style', 'class'], () => {});
      expect(observed(observe)).toEqual({
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'style']
      });

      unregister();
      expect(observed(observe)).toEqual({
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class']
      });
    });

    test('should stop watching attributes, then everything, as matchers unregister', () => {
      const observe = vi.spyOn(MutationObserver.prototype, 'observe');
      const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');

      const unregisterAdded = mutationObserver.onElementAdded('.target', () => {});
      const unregisterAttribute = mutationObserver.onAttributeChange(document.body, ['class'], () => {});

      unregisterAttribute();
      expect(observed(observe)).toEqual({ childList: true, subtree: true });

      const observeCalls = observe.mock.calls.length;
      unregisterAdded();
      expect(observe.mock.calls).toHaveLength(observeCalls);
      expect(leftDisconnected(observe, disconnect)).toBe(true);
    });

    test('should not re-observe while the options stay the same', () => {
      const observe = vi.spyOn(MutationObserver.prototype, 'observe');

      mutationObserver.onElementAdded('.one', () => {});
      mutationObserver.onElementAdded('.two', () => {})();
      mutationObserver.onElementAdded('.three', () => {});

      expect(observe).toHaveBeenCalledExactlyOnceWith(document.documentElement, { childList: true, subtree: true });
    });

    test('should still deliver changes made before the options changed', async () => {
      const found: HTMLElement[] = [];
      mutationObserver.onElementAdded('.target', (el) => {
        found.push(el);
      });
      const unregister = mutationObserver.onAttributeChange(document.body, ['class'], () => {});

      const el = document.createElement('div');
      el.className = 'target';
      document.body.appendChild(el);
      unregister();

      await tick();

      expect(found).toEqual([el]);
    });
  });

  describe('onAttributeChange', () => {
    test('should fire when a named attribute changes on the element itself', async () => {
      const element = document.createElement('div');
      const child = document.createElement('span');
      element.appendChild(child);
      document.body.appendChild(element);

      const found: HTMLElement[] = [];
      mutationObserver.onAttributeChange(element, ['class'], (el) => {
        found.push(el);
      });

      // Another watcher of data-other, so the change reaches the observer and only this matcher's own filter leaves it
      mutationObserver.onAttributeChange(document.body, ['data-other'], () => {});
      child.className = 'child';
      element.setAttribute('data-other', 'x');
      element.appendChild(document.createElement('span'));
      await tick();
      expect(found).toEqual([]);

      element.className = 'changed';
      await tick();
      expect(found).toEqual([element]);
    });
  });

  describe('onElementRemoved', () => {
    test('should fire once when the element, or an ancestor, leaves the page, and be let go', async () => {
      const wrapper = document.createElement('div');
      const element = document.createElement('span');
      wrapper.append(element);
      document.body.append(wrapper);
      const removed = vi.fn<(element: HTMLElement) => void>();
      mutationObserver.onElementRemoved(element, removed);

      wrapper.remove();
      await tick();
      document.body.append(wrapper);
      wrapper.remove();
      await tick();

      expect(removed).toHaveBeenCalledExactlyOnceWith(element);
    });

    test('should not fire for an element moved within the page, or for other removals', async () => {
      const element = document.createElement('span');
      const other = document.createElement('p');
      document.body.append(element, other);
      const removed = vi.fn<(element: HTMLElement) => void>();
      onTestFinished(mutationObserver.onElementRemoved(element, removed));

      document.body.prepend(element);
      other.remove();
      await tick();

      expect(removed).not.toHaveBeenCalled();
    });
  });

  describe('a failing callback', () => {
    test('should not stop the other matchers, and is logged', async () => {
      const error = vi.spyOn(logger, 'error').mockImplementation(() => {});
      const found: string[] = [];
      mutationObserver.onElementAdded('.target', () => {
        throw new Error('first');
      });
      mutationObserver.onElementAdded('.target', async () => {
        throw new Error('second');
      });
      mutationObserver.onElementAdded('.target', (el) => {
        found.push(el.id);
      });

      document.body.innerHTML = '<div class="target" id="a"></div>';
      document.body.appendChild(Object.assign(document.createElement('div'), { className: 'target', id: 'b' }));
      await tick();

      expect(found).toEqual(['a', 'b']);
      expect(error.mock.calls.map(([scope, cause]) => [scope, (cause as Error).message])).toEqual([
        ['mutation-observer', 'first'],
        ['mutation-observer', 'first'],
        ['mutation-observer', 'second'],
        ['mutation-observer', 'second']
      ]);
    });
  });

  test('stop disconnects the observer so no further matches fire', async () => {
    const found: HTMLElement[] = [];
    mutationObserver.onElementAdded('.target', (el) => {
      found.push(el);
    });
    mutationObserver.stop();

    const el = document.createElement('div');
    el.className = 'target';
    document.body.appendChild(el);
    await tick();

    expect(found).toEqual([]);
  });
});
