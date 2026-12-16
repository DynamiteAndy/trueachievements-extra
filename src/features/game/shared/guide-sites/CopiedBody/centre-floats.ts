// Elements that end a run of text: a paragraph of the copied text ends at one, or at a blank line (two line breaks)
const blocks = new Set([
  'P',
  'DIV',
  'UL',
  'OL',
  'TABLE',
  'BLOCKQUOTE',
  'FIGURE',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'HR'
]);

const isBreak = (node: Node | null): boolean => node?.nodeName === 'BR';

// The next node that isn't only white space
const nextShown = (node: Node | null): Node | null => {
  let next = node;
  while (next?.nodeType === Node.TEXT_NODE && !next.textContent?.trim()) {
    next = next.nextSibling;
  }
  return next;
};

// The text the floated picture sits beside: what follows it in its paragraph, up to a block or a blank line; or, for a
// picture between paragraphs or alone in its own (as XboxAchievements' reviews place them), the next paragraph. Null
// for none
const textBeside = (picture: Element): Range | null => {
  const range = picture.ownerDocument.createRange();
  let last: Node | null = null;

  for (let node = picture.nextSibling; node; node = node.nextSibling) {
    if (blocks.has(node.nodeName) || (isBreak(node) && isBreak(nextShown(node.nextSibling)))) {
      break;
    }
    last = node;
  }

  if (last) {
    range.setStartAfter(picture);
    range.setEndAfter(last);
    if (range.toString().trim()) {
      return range;
    }
  }

  // A picture between paragraphs, or alone in its own
  const next =
    picture.parentElement?.tagName === 'P' ? picture.parentElement.nextElementSibling : picture.nextElementSibling;
  if (next?.tagName === 'P' && next.textContent.trim()) {
    range.selectNodeContents(next);
    return range;
  }

  return null;
};

// Moves each floated picture (the Resero sites' image-style-align-left and -right) down, to the middle of the text it
// sits beside, so the space its paragraph leaves under it is shared above and below it. Its shape leaves out that top
// margin, so the lines above the picture run the full width rather than beside an empty gap. That changes how tall the
// paragraph is, so it's measured again after each move, until it stays put. Moving it can also send a line from beside
// it to above it and back (Gears of War 2's review on TrueAchievements), so the middle flips between two places: then it
// keeps the higher one, rather than flipping on every frame
export const centreFloats = (body: Element): void => {
  for (const picture of body.querySelectorAll<HTMLElement>('.image-style-align-left, .image-style-align-right')) {
    const beside = textBeside(picture);
    const tried: number[] = [];

    for (let pass = 0; pass < maxPasses; pass++) {
      const margin = Number.parseFloat(picture.style.marginTop) || 0;
      const box = picture.getBoundingClientRect();
      const spare = beside ? beside.getBoundingClientRect().bottom - (box.top - margin) - box.height : 0;
      const centred = Math.max(0, Math.round(spare / 2));

      if (Math.abs(centred - margin) < 1) {
        break;
      }

      tried.push(margin);
      const looped = tried.indexOf(centred);
      place(picture, looped === -1 ? centred : Math.min(...tried.slice(looped)));

      if (looped !== -1) {
        break;
      }
    }
  }
};

// The most times a picture is measured and moved in one go: each move can rewrap the text beside it, so it's measured
// again until it stops moving
const maxPasses = 6;

const place = (picture: HTMLElement, margin: number): void => {
  picture.style.marginTop = margin ? `${margin}px` : '';
  picture.style.shapeOutside = margin ? `inset(${margin}px 0 0 0)` : '';
};
