// A page global replaced for this test, or added where the test page has none (the site's tinymce), and put back as it
// was when the test ends, even when it fails: call it in the test or its `beforeEach`, with no `afterEach` of its own.
// Not `vi.stubGlobal`, which leaves it for later spec files: unstubbing every global would take the setup's
// Tampermonkey stubs too
export const stubPageGlobal = (name: string, value: unknown): void => {
  const before = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, { value, writable: true, configurable: true, enumerable: true });
  onTestFinished(() => {
    if (before) {
      Object.defineProperty(globalThis, name, before);
    } else {
      Reflect.deleteProperty(globalThis, name);
    }
  });
};
