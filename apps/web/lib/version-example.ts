/**
 * Which of the example's facts and skills (`home.hero.example` of the dictionaries, the same order in every language) a
 * version for each of its jobs shows, the first ones first. Those the vacancy asks for come first: `MATCHED` of them.
 */
export const VERSION_ORDER = [
  { facts: [0, 1, 2, 5], skills: [0, 1, 2, 3] },
  { facts: [2, 3, 0, 4], skills: [2, 3, 0, 4] },
  { facts: [4, 5, 3, 0], skills: [4, 5, 2, 0] },
] as const;
export const MATCHED = 2;
