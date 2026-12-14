import { find, setHtml, setSettings, tick } from '@ta-x-test';

import staffStyles from '../styles';

import attributes from './attributes';
import { improveImageSelector } from './improved-image-selector';
import styles from './styles';
import skin from './tinymce/charcoal/skin.scss';

// What the site's editor skin (skin.min.css) gives everything in the editor, where Add Image puts the selector
const siteSkin = '.mce-container, .mce-container * { background: transparent; color: #333; }';

// The image selector is in the editor's theme, which Toggle Theme can set opposite to the site's. The site's dark theme
// colours the selector too, so each editor theme is checked on both. The colours are the stylesheets' own, as nothing
// here is drawn
describe('staff/walkthrough/edit-walkthrough-page/image-selector-theme', () => {
  const pairings = [
    { site: 'dark', editor: 'dark' },
    { site: 'normal', editor: 'dark' },
    { site: 'normal', editor: '' },
    { site: 'dark', editor: '' }
  ];
  const selector = (): HTMLElement => find('#oWalkthroughImageViewer');

  // The colour behind a part: its own, or that of the nearest box around it to have one
  const colourBehind = (part: Element): string => {
    const { backgroundColor } = getComputedStyle(part);
    const drawn = backgroundColor && !['transparent', '#0000'].includes(backgroundColor);

    return drawn || !part.parentElement ? backgroundColor : colourBehind(part.parentElement);
  };
  const colours = (part: string): string => {
    const element = find(part, selector());

    return `${getComputedStyle(element).color} on ${colourBehind(element)}`;
  };

  // The edit page, with the selector in the editor's toolbar as once Add Image has opened it
  const openSelector = ({ site, editor }: (typeof pairings)[number]): void => {
    setHtml('@ta-x-test-views/staff-edit-walkthrough-page/asdivine-dios-edit-page.html', { styles: true });
    const sheet = document.createElement('style');
    sheet.textContent = `${siteSkin}${skin}`;
    // Before the site's CSS: happy-dom counts the `*` as a tag, so after it the skin would win over the selector's own box
    document.head.prepend(sheet);
    onTestFinished(() => sheet.remove());

    find('.page').setAttribute('data-theme', site);
    document.body.classList.add(staffStyles.staff);
    document.body.setAttribute(attributes.theme, editor);
    const toolbar = document.createElement('div');
    toolbar.className = 'mce-container';
    const holder = selector();
    holder.replaceWith(toolbar);
    toolbar.append(holder);
  };

  test.each(pairings)(
    "should colour the improved selector by the editor's theme ('$editor'), on the site's '$site' theme",
    async (pairing) => {
      openSelector(pairing);
      setSettings({ 'staff.walkthrough.editWalkthroughPage.improvedImageSelector': true });
      onTestFinished(improveImageSelector());
      await tick();

      expect({
        heading: colours('.itemname'),
        addImages: colours("a[title='Add images']"),
        imageName: colours(`.${styles.improvedImageSelectorImageTitle}`)
      }).toEqual(
        pairing.editor === 'dark'
          ? { heading: '#b5b9bf on #2f3740', addImages: '#4caddb on #2f3740', imageName: '#b5b9bf on #2f3740' }
          : { heading: '#333 on #fff', addImages: '#333 on #fff', imageName: '#333 on rgb(248, 248, 248)' }
      );
    }
  );

  // With Improved Image Selector off
  test.each(pairings)(
    "should colour the site's own selector by the editor's theme ('$editor'), on the site's '$site' theme",
    (pairing) => {
      openSelector(pairing);

      expect({ heading: colours('.itemname'), addImages: colours("a[title='Add images']") }).toEqual(
        pairing.editor === 'dark'
          ? { heading: '#b5b9bf on #2f3740', addImages: '#4caddb on #2f3740' }
          : { heading: '#333 on rgb(248, 248, 248)', addImages: '#333 on rgb(248, 248, 248)' }
      );
    }
  );
});
