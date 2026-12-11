-- Emails are stored trimmed and lower-cased (see src/email.ts), so that
-- `User@Mail.com` and `user@mail.com` are one account. Fails on the unique
-- index if two accounts differ only by case; merge or delete one first.
UPDATE "User" SET "email" = lower(trim("email")) WHERE "email" <> lower(trim("email"));
