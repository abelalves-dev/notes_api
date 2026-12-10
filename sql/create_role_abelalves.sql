-- Script to create the `abelalves` role with permissions to manage tables and apply RLS,
-- ensuring it does NOT bypass RLS policies (NOSUPERUSER + NOBYPASSRLS)
-- and that tables owned by it also enforce RLS rules on the owner (FORCE ROW LEVEL SECURITY).

-- 1. Create the role if it does not exist yet (change the password as needed)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'abelalves') THEN
        CREATE ROLE abelalves WITH
            LOGIN
            PASSWORD 'abelalves'
            NOSUPERUSER
            NOCREATEDB
            NOCREATEROLE
            NOBYPASSRLS;
    ELSE
        ALTER ROLE abelalves WITH
            LOGIN
            NOSUPERUSER
            NOCREATEDB
            NOCREATEROLE
            NOBYPASSRLS;
    END IF;
END
$$;

-- 2. Grant permissions on the current database and the public schema
DO $$
BEGIN
    EXECUTE format('GRANT CONNECT, CREATE ON DATABASE %I TO abelalves', current_database());
END
$$;

GRANT USAGE, CREATE ON SCHEMA public TO abelalves;

-- 3. Transfer ownership of all existing tables and sequences in the public schema to `abelalves`
--    and enable + force RLS on those tables (so the owner is also subject to the policies)
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
    LOOP
        EXECUTE format('ALTER TABLE public.%I OWNER TO abelalves', r.tablename);
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.tablename);
        EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', r.tablename);
    END LOOP;

    FOR r IN
        SELECT sequence_name
        FROM information_schema.sequences
        WHERE sequence_schema = 'public'
    LOOP
        EXECUTE format('ALTER SEQUENCE public.%I OWNER TO abelalves', r.sequence_name);
    END LOOP;
END
$$;

-- Note:
-- For newly created tables in the future (e.g., via migrations run by the `abelalves` role),
-- remember to run in the migration:
--   ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;
--   ALTER TABLE <table> FORCE ROW LEVEL SECURITY;
