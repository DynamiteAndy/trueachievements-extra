import fs from 'node:fs';
import path from 'node:path';

import content from '../../src/features/staff/walkthrough/edit-walkthrough-page/tinymce/charcoal/content.scss';
import skin from '../../src/features/staff/walkthrough/edit-walkthrough-page/tinymce/charcoal/skin.scss';

import webTransform from './web';

// The test plugin compiles a stylesheet import to its CSS, as the build's loaders do. Vite's and Vitest's own CSS steps
// would make it an empty string, which a spec comparing what was added with the import would pass on
describe('test/plugins/web', () => {
  test.each([
    { name: 'the dark skin', css: skin, selector: '.mce-' },
    { name: "the dark editor's content", css: content, selector: 'body' }
  ])('should give $name as its compiled CSS', ({ css, selector }) => {
    expect(css).toContain(selector);
    // Compressed, as the build has it
    expect(css).not.toContain('\n  ');
  });

  // How the mutation check changes a stylesheet in memory (test/tools/mutate)
  describe('with a reader of its own', () => {
    const compiled = (readStylesheet?: (file: string) => string): string => {
      const file = path.resolve('src/scss/index.scss');
      return webTransform({ readStylesheet }).load(`\0ta-x-scss:${file}.js`) ?? '';
    };
    const read = (file: string): string => fs.readFileSync(file, 'utf8');

    test('should give the same CSS when nothing is changed', () => {
      expect(compiled(read)).toBe(compiled());
    });

    test.each([
      { name: 'a partial', file: '_hideable-row.scss', from: 'font-size: 1.4rem', to: 'font-size: 98.7rem' },
      { name: 'a file on the load path', file: 'variables.scss', from: '767px', to: '987px' }
    ])('should compile the source it gives for $name', ({ file, from, to }) => {
      const css = compiled((sheet) => (path.basename(sheet) === file ? read(sheet).replace(from, to) : read(sheet)));

      expect(compiled()).not.toContain(to.split(' ').at(-1));
      expect(css).toContain(to.split(' ').at(-1));
    });
  });
});
