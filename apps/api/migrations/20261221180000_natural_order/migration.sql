-- The alphabetical order of lists: numbers by value ("CV 2" before "CV 10"),
-- the same in every language. The workplace sorts with the same rules
-- (Intl.Collator), so a list looks alike whoever orders it.
CREATE COLLATION "natural_order" (provider = icu, locale = 'en-u-kn');
