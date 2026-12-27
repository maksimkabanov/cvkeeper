-- Orders between the accounts and the rest of api, which are one transaction now. The release before this one neither
-- reads nor writes these tables.

DROP TABLE "AccountDeletion";
DROP TABLE "AccountPlans";
DROP TABLE "AccountPlansOrder";
DROP TABLE "Company";
