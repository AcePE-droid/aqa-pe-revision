-- Who currently has access to the premium section.
--
-- A row means "this user has premium". No row means they don't. Kept in its
-- own table rather than as a `profiles.is_premium` column on purpose:
-- profiles carries a select-to-authenticated policy with `using (true)` (see
-- 20260909000000_friends_system.sql) because friend search needs to read
-- every profile, so a column there would tell every signed-in student which
-- of their classmates is paying. This table is readable only by its owner.
--
-- Stripe columns (customer id, subscription id, current period end) land here
-- later. For now a row is granted by hand from the Supabase dashboard, which
-- is what makes the locked and unlocked states walkable on a preview
-- deployment before any payment code exists.

create table if not exists public.premium_access (
  user_id uuid primary key references auth.users (id) on delete cascade,
  granted_at timestamptz not null default now(),
  -- Free-text reason the access was granted (e.g. "manual test grant",
  -- "comp account"). Replaced by real subscription fields once Stripe lands.
  note text
);

alter table public.premium_access enable row level security;

-- Read-only, and only your own row. There is deliberately NO insert or update
-- policy for `authenticated`: a student must never be able to grant
-- themselves premium. Rows are written by the service role (the Supabase
-- dashboard, or the Stripe webhook later), which bypasses RLS.
-- Dropped first so the whole file can be run twice without erroring. Every
-- other statement here is already safe to re-run (`if not exists`, `enable
-- row level security`, `grant`), but `create policy` is not, and this
-- migration is applied by hand in the SQL Editor as well as by `db push`.
-- Without this, the second run stops here and any later migration in the
-- same push never gets applied.
drop policy if exists "Users can see their own premium access" on public.premium_access;

create policy "Users can see their own premium access"
  on public.premium_access for select to authenticated
  using (auth.uid() = user_id);

grant select on public.premium_access to authenticated;
