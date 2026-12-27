-- Rooms a signed-in person has visited. Live room data never lands here.
create table if not exists public.saved_rooms (
  user_id text not null,
  code text not null,
  label text not null default '',
  visited_at timestamptz not null default now(),
  primary key (user_id, code)
);

create index if not exists saved_rooms_recent
  on public.saved_rooms (user_id, visited_at desc);

-- No policies on purpose: only the server (secret key) reads or writes.
alter table public.saved_rooms enable row level security;
revoke all on public.saved_rooms from public, anon, authenticated;
grant select, insert, update, delete on public.saved_rooms to service_role;

-- Each person keeps their newest 20 rooms, the same number the app asks for.
create or replace function public.trim_saved_rooms() returns trigger
language plpgsql set search_path = '' as $$
begin
  delete from public.saved_rooms r
  using (
    select code from public.saved_rooms
    where user_id = new.user_id
    order by visited_at desc, code
    offset 20
  ) extra
  where r.user_id = new.user_id and r.code = extra.code;
  return null;
end $$;

revoke all on function public.trim_saved_rooms() from public, anon, authenticated;

create or replace trigger saved_rooms_trim
  after insert on public.saved_rooms
  for each row execute function public.trim_saved_rooms();

-- Once, for lists that were already longer.
delete from public.saved_rooms r
using (
  select user_id, code, row_number() over (partition by user_id order by visited_at desc, code) as n
  from public.saved_rooms
) extra
where extra.n > 20 and r.user_id = extra.user_id and r.code = extra.code;
