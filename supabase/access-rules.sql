-- Access rules for horizonCAS. Safe to run more than once.
--
-- Only people listed in private.staff can read or change data. Run this after
-- the accounts exist (Authentication > Users, name@horizoncas.example) and the
-- app version with the sign-in is live, or nobody can load anything.
--
-- To block one person: delete their account under Authentication > Users.

begin;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table if not exists private.staff (
    user_id uuid primary key references auth.users (id) on delete cascade
);
alter table private.staff enable row level security;
revoke all on private.staff from public, anon, authenticated;

insert into private.staff (user_id)
select id from auth.users
where email in (
    'andre@horizoncas.example',
    'dian@horizoncas.example',
    'jaco@horizoncas.example',
    'callie@horizoncas.example',
    'wiseman@horizoncas.example'
)
on conflict do nothing;

do $$
begin
    if not exists (select 1 from private.staff) then
        raise exception 'No staff accounts yet. Create them first, or everyone is locked out.';
    end if;
end $$;

create or replace function private.is_staff() returns boolean
language sql stable security definer set search_path = ''
as $$
    select exists (select 1 from private.staff where user_id = (select auth.uid()));
$$;
revoke all on function private.is_staff() from public, anon;
grant execute on function private.is_staff() to authenticated;

do $$
declare
    t text;
    p text;
begin
    foreach t in array array[
        'customers', 'machines', 'parts', 'machine_parts',
        'jobs', 'job_technicians', 'job_history'
    ] loop
        -- Older rules would still let others in, because rules add up
        for p in select policyname from pg_policies
                 where schemaname = 'public' and tablename = t loop
            execute format('drop policy %I on public.%I', p, t);
        end loop;

        execute format('alter table public.%I enable row level security', t);
        execute format('revoke all on public.%I from anon', t);
        execute format('grant select, insert, update, delete on public.%I to authenticated', t);
        execute format(
            'create policy "Staff only" on public.%I for all to authenticated
             using ((select private.is_staff())) with check ((select private.is_staff()))', t);
    end loop;
end $$;

commit;
