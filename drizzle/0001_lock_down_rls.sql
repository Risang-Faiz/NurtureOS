-- Lock every table down at the database level.
-- The site talks to Postgres only from the server, as the owner role, which
-- bypasses RLS. Enabling RLS with NO policies means any other client (for
-- example Supabase's public REST API with the anon key) can neither read nor
-- write these tables. Public pages never query the DB from the browser.
ALTER TABLE "projects" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "profile" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "site_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "login_attempts" ENABLE ROW LEVEL SECURITY;
