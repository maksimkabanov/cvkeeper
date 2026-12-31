/** Letters as people write their names in addresses; `index.ts` brings spellings together instead. */
const LATIN: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", ґ: "g", д: "d", е: "e", ё: "e", є: "ie", ж: "zh", з: "z", и: "i", і: "i", ї: "i",
  й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ў: "u", ф: "f", х: "kh",
  ц: "ts", ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  // Kazakh and Tatar, Serbian and Macedonian
  ә: "a", ғ: "g", қ: "q", ң: "n", ө: "o", ұ: "u", ү: "u", һ: "h", җ: "j",
  ј: "j", љ: "lj", њ: "nj", ћ: "c", ђ: "dj", џ: "dz", ѕ: "dz",
  α: "a", β: "v", γ: "g", δ: "d", ε: "e", ζ: "z", η: "i", θ: "th", ι: "i", κ: "k", λ: "l", μ: "m", ν: "n", ξ: "x",
  ο: "o", π: "p", ρ: "r", σ: "s", ς: "s", τ: "t", υ: "y", φ: "f", χ: "ch", ψ: "ps", ω: "o",
  ß: "ss", æ: "ae", œ: "oe", ø: "o", ł: "l", đ: "d", ð: "d", þ: "th", ı: "i",
};

export const ADDRESS_NAME_MAX_LENGTH = 60;

const latin = (text: string) => text.replace(/[^a-z0-9]/g, (letter) => LATIN[letter] ?? letter);

/**
 * A text as a part of an address: small Latin letters, digits and single hyphens. Empty when nothing of it can be
 * written so, as of a name in Chinese.
 */
export const addressName = (text: string): string =>
  // Before the marks are taken off, as "й" is a letter of its own, and after it, for the letters under them
  latin(
    latin(text.toLowerCase().normalize("NFC"))
      .normalize("NFD")
      .replace(/[\p{M}'’`ʼ]/gu, ""),
  )
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, ADDRESS_NAME_MAX_LENGTH + 1)
    .replace(/^-/, "")
    .slice(0, ADDRESS_NAME_MAX_LENGTH)
    .replace(/-$/, "");
