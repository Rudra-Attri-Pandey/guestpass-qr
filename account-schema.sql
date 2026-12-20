-- Review-only schema; apply through a tracked Supabase migration after approval.
-- Existing pilot data is intentionally NOT copied to the new account table.
begin;
create table public.guest_passes_accounts (
  owner_id uuid not null default auth.uid() references auth.users(id),
  id text primary key, name text not null, phone text not null, purpose text not null, host text not null, checked_in_at timestamptz not null default now(), checked_out_at timestamptz, status text not null default 'Active', created_at timestamptz not null default now()
);
alter table public.guest_passes_accounts enable row level security;
revoke all on public.guest_passes_accounts from anon, authenticated;
grant select, insert, update, delete on public.guest_passes_accounts to authenticated;
create index guest_passes_accounts_owner_idx on public.guest_passes_accounts(owner_id);
create policy owner_select on public.guest_passes_accounts for select to authenticated using ((select auth.uid()) = owner_id);
create policy owner_insert on public.guest_passes_accounts for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy owner_update on public.guest_passes_accounts for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy owner_delete on public.guest_passes_accounts for delete to authenticated using ((select auth.uid()) = owner_id);
commit;
