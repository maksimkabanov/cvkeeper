# @repo/same-person

Tells whether two names and emails are of one person, so that a company does not get the same employee twice.

- **Any alphabet.** "Юрий Соловьёв" is "Yuri Solovyev": both are brought to one spelling first.
- **The email decides.** Without one the names are compared in any order, also when one leaves out a middle name.
- **One set of rules.** `api` picks the employees who may be alike, and the browser compares only these with the rows of a file.
- **Names in addresses.** `addressName` writes "Максим Кабанов" as `maksim-kabanov`; the browser shows what `api` will make of it.

```bash
pnpm --filter @repo/same-person test
```
