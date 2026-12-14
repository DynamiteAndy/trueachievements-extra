// The preview's side column
export const asideSelector = '.page aside';

export const mainSelector = '.page main';

// Widens the content over the side column's place, by the site's no-aside class on main and its parent. Returns what
// takes off only the classes added here
export const widenMain = (): (() => void) => {
  const main = document.querySelector(mainSelector);
  const widened = [main, main?.parentElement].filter(
    (element): element is HTMLElement => !!element && !element.classList.contains('no-aside')
  );
  widened.forEach((element) => element.classList.add('no-aside'));

  return () => widened.forEach((element) => element.classList.remove('no-aside'));
};

// The preview without its side column: the content widened and the aside gone. Used while "Fill In Side Column" is off,
// and while it's on but there's nothing to show. Returns what puts the side column back where it was. Each part is
// skipped if the site's markup isn't there
export const hideAside = (): (() => void) => {
  const narrow = widenMain();
  const place = document.createComment('');
  const aside = document.querySelector(asideSelector);
  aside?.replaceWith(place);

  return () => {
    if (aside) {
      place.replaceWith(aside);
    }
    narrow();
  };
};
