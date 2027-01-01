-- The same for the people of offers, then the table itself.
BEGIN;
LOCK TABLE "OfferPerson" IN ACCESS EXCLUSIVE MODE;
-- DropTable
DROP TABLE "PageTicket";
COMMIT;
