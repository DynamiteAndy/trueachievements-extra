// Below this, a colour an author chose for their own site's background can't be read on ours: WCAG's least contrast
// for large text. An author's highlight colours on the dark theme sit just above it (about 3.3), black at 1.4
export const leastContrast = 3;

const channels = (colour: string): number[] | undefined => {
  const parts = colour.match(/[\d.]+/g)?.map(Number);
  return parts && parts.length >= 3 ? parts : undefined;
};

const transparent = (colour: string): boolean => {
  const parts = channels(colour);
  return !parts || parts[3] === 0;
};

// WCAG's relative luminance
const luminance = ([red, green, blue]: number[]): number => {
  const linear = (value: number): number => {
    const share = value / 255;
    return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  };

  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
};

export const contrast = (first: string, second: string): number | undefined => {
  const a = channels(first);
  const b = channels(second);
  if (!a || !b) {
    return undefined;
  }

  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
};

// The colour the text sits on: the nearest of the body and its ancestors with a background of its own
const backgroundOf = (element: HTMLElement): string | undefined => {
  for (let current: HTMLElement | null = element; current; current = current.parentElement) {
    const background = getComputedStyle(current).backgroundColor;
    if (!transparent(background)) {
      return background;
    }
  }

  return undefined;
};

// Once the body and its ancestors stop changing: the site fades its background between themes (transition: all on
// main), so read as the theme switches, it's still the old one
export const whenSettled = async (element: HTMLElement): Promise<void> => {
  const animations: Animation[] = [];
  for (let current: HTMLElement | null = element; current; current = current.parentElement) {
    animations.push(...current.getAnimations());
  }

  await Promise.allSettled(animations.map(({ finished }) => finished));
};

// The author's text colours are kept unless unreadable on the theme now shown, so each element's own is remembered:
// a colour taken away on one theme comes back on the other
export const hideUnreadableColours = (body: HTMLElement): void => {
  const background = backgroundOf(body);
  body.querySelectorAll<HTMLElement>('[style*="color"], [data-ta-x-colour]').forEach((element) => {
    // Read as computed, since a named colour (black) has no channels to measure
    if (element.dataset.taXColour === undefined && element.style.color) {
      element.dataset.taXColour = getComputedStyle(element).color;
    }
    const colour = element.dataset.taXColour;
    if (!colour) {
      return;
    }

    const ratio = background ? contrast(colour, background) : undefined;
    if (ratio !== undefined && ratio < leastContrast) {
      element.style.removeProperty('color');
    } else {
      element.style.color = colour;
    }
  });
};
