// Imports nothing, as the spec setup (test/mocks/page.ts) loads it for every spec

// Where happy-dom starts each spec file: a page that's none of the site's
export const defaultUrl = 'http://localhost:3000/';

// Features mark the page with classes and attributes on <html> and <body> (e.g. the staff pages' body class), which
// would otherwise carry over into the next test's page
export const clearPageAttributes = (): void => {
  [document.documentElement, document.body]
    .filter((element) => element !== null)
    .forEach((element) => {
      [...element.attributes].forEach(({ name }) => element.removeAttribute(name));
    });
};
