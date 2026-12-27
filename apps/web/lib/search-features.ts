import type { Feature } from "../content/features";

/** How much a word found in the answer counts against one in the title, the question or the hidden words. */
const ANSWER_WEIGHT = 0.3;
/** What is much worse than the best find is left out. */
const WORTH_SHOWING = 0.5;

/** Words in small letters without accents: "Currículum" and "curriculum" are the same. */
const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .match(/[\p{L}\p{N}]+/gu) ?? [];

/** The beginning of a word, or the same word with another ending ("вакансии" and "вакансию"). */
function isLike(asked: string, word: string) {
  if (word.startsWith(asked)) return true;
  const stem = Math.max(4, Math.min(asked.length, word.length) - 2);
  return asked.length >= stem && word.startsWith(asked.slice(0, stem));
}

/**
 * The features that fit what was typed, the best first. A word found everywhere ("how", "resume") says little, so the
 * rarer a word is, the more it counts, and one found nowhere is ignored.
 */
export function searchFeatures(features: Feature[], query: string): Feature[] {
  const asked = [...new Set(wordsOf(query))];
  const texts = features.map(({ title, question, search, answer }) => ({
    main: wordsOf(`${title} ${question} ${search}`),
    answer: wordsOf(answer),
  }));
  const scores = features.map(() => 0);

  for (const word of asked) {
    const finds = texts.map(({ main, answer }) => {
      if (main.some((other) => isLike(word, other))) return 1;
      return answer.some((other) => isLike(word, other)) ? ANSWER_WEIGHT : 0;
    });
    const count = finds.filter(Boolean).length;
    finds.forEach((find, index) => {
      scores[index]! += find * Math.log(1 + features.length / (count || 1));
    });
  }

  const best = Math.max(...scores);
  if (best <= 0) return [];
  return features
    .map((feature, index) => ({ feature, score: scores[index]! }))
    .filter(({ score }) => score >= best * WORTH_SHOWING)
    .sort((a, b) => b.score - a.score)
    .map(({ feature }) => feature);
}
