import { searchTerms } from './lookup-terms';

test.each([
  {
    why: 'the name as written when the store has the same one',
    row: {
      name: 'Child of Light® Ultimate Edition',
      storeSlug: 'Child-of-Light-Ultimate-Edition',
      gameUrl: '/game/Child-of-Light/achievements'
    },
    terms: ['Child of Light® Ultimate Edition', 'Child of Light']
  },
  {
    why: 'an "&" the store’s address spells out',
    row: {
      name: 'Session: Year One & Two',
      storeSlug: 'Session-Year-One-and-Two',
      gameUrl: '/game/Session/achievements'
    },
    terms: ['Session: Year One & Two', 'Session']
  },
  {
    why: 'the edition after "--", with the word before it',
    row: {
      name: 'EA SPORTS Madden NFL 26',
      storeSlug: 'EA-SPORTS-Madden-NFL-26--Digital-Deluxe-Edition',
      gameUrl: '/game/Madden-NFL-26/achievements'
    },
    terms: ['26 - Digital Deluxe Edition', 'Madden NFL 26']
  },
  {
    why: "the game's name when the store's starts with it",
    row: { name: 'Alan Wake Remaster', storeSlug: 'Alan-Wake-Complete', gameUrl: '/game/Alan-Wake/achievements' },
    terms: ['Alan Wake', 'Alan']
  },
  {
    why: "the store's name when nothing else fits",
    row: { name: 'Halo', storeSlug: 'The-Master-Chief-Collection', gameUrl: '/game/Halo-MCC/achievements' },
    terms: ['The Master Chief Collection', 'Halo MCC']
  },
  {
    why: 'one term when there is nothing shorter to try',
    row: { name: 'Abyssus', storeSlug: 'Abyssus', gameUrl: '/game/Abyssus/achievements' },
    terms: ['Abyssus']
  },
  {
    why: 'the longest part of a name between its symbols',
    row: {
      name: "Assassin's Creed® Mirage",
      storeSlug: 'Assassins-Creed-Mirage--Deluxe',
      gameUrl: '/game/Assassins-Creed-Mirage/achievements'
    },
    terms: ['Mirage - Deluxe', 'Assassin']
  }
])('should search for $why', ({ row, terms }) => {
  expect(searchTerms(row)).toEqual(terms);
});
