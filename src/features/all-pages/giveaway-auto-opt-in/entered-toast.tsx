import type { ToastMessage } from '@ta-x-ui';

// The giveaway's game, when the site's response names it
type GiveawayGame = { href: string; title: string };

// The toast after entering a giveaway, linking its game when the response names it
export const enteredToast = (game: GiveawayGame | null): ToastMessage => ({
  text: game ? (
    <>
      Entered giveaway for <a href={game.href}>{game.title}</a>.
    </>
  ) : (
    'Giveaway entered.'
  ),
  type: 'success',
  timeoutMs: 5000
});
