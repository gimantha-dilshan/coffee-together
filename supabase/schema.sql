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
