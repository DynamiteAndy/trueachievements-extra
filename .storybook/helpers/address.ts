// Starts a feature that goes by the page's address (which rows have a price, which wishlist to read) at the address it
// has on the site, then puts Storybook's own back, so a reload or Storybook's navigation still finds the story
export const startAt = async <Started>(address: string, start: () => Promise<Started>): Promise<Started> => {
  const storybookAddress = window.location.href;
  window.history.replaceState(window.history.state, '', address);

  try {
    return await start();
  } finally {
    window.history.replaceState(window.history.state, '', storybookAddress);
  }
};
