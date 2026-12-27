-- Gives api a role of its own in Postgres, which owns its database and no other: only dumps and people use the superuser.
--
-- Runs after init-dbs.sql on the first start of the stacks in the root, and by deploy/db-roles.sh on a server. Repeating
-- it is safe: it also sets the password anew and takes over what the superuser made or a dump brought back.
\set ON_ERROR_STOP on
\getenv api_password API_DB_PASSWORD

SELECT 'CREATE ROLE cvkeeper_api' WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'cvkeeper_api') \gexec
ALTER ROLE cvkeeper_api LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD :'api_password';

ALTER DATABASE cvkeeper_api OWNER TO cvkeeper_api;
REVOKE ALL ON DATABASE cvkeeper_api FROM PUBLIC;

-- What migrations made before the roles. A sequence of a column and the type of a table follow their table. Each statement
-- is on its own and gives up after 5 seconds, so a running service never waits for long. The database has the name of its role.
SELECT $sql$
  SELECT format('ALTER %s OWNER TO %I', object, current_database())
  FROM (
    SELECT 'SCHEMA public' AS object, nspowner AS owner FROM pg_namespace WHERE nspname = 'public'
    UNION ALL
    SELECT CASE relkind WHEN 'S' THEN 'SEQUENCE ' WHEN 'v' THEN 'VIEW ' WHEN 'm' THEN 'MATERIALIZED VIEW ' ELSE 'TABLE ' END
      || oid::regclass, relowner
    FROM pg_class c
    WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r', 'p', 'v', 'm', 'S')
      AND NOT (relkind = 'S' AND EXISTS (
        SELECT FROM pg_depend WHERE classid = 'pg_class'::regclass AND objid = c.oid AND deptype IN ('a', 'i')))
    UNION ALL
    SELECT 'TYPE ' || oid::regtype, typowner FROM pg_type
    WHERE typnamespace = 'public'::regnamespace AND typtype IN ('e', 'd')
    UNION ALL
    SELECT 'ROUTINE ' || oid::regprocedure, proowner FROM pg_proc WHERE pronamespace = 'public'::regnamespace
  ) AS objects
  WHERE pg_get_userbyid(owner) <> current_database()
$sql$ AS take_over \gset

\connect cvkeeper_api
SET lock_timeout = '5s';
:take_over \gexec
