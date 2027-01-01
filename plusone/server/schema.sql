-- Plus One: every table is locked to the public API; only the edge function reads or writes.
create table if not exists config(k text primary key, v text not null);
create table if not exists players(id uuid primary key default gen_random_uuid(), name text not null, tz text not null default 'Europe/London', joined int not null, remind text not null default '19:00');
create unique index if not exists players_name on players(lower(name));
create table if not exists tokens(hash text primary key, player uuid not null references players on delete cascade, at timestamptz not null default now());
create table if not exists subs(endpoint text primary key, player uuid not null references players on delete cascade, p256dh text not null, auth text not null);
create table if not exists uploads(path text primary key, player uuid not null references players on delete cascade, kind text not null, day int not null, at timestamptz not null default now());
create table if not exists posts(player uuid not null references players on delete cascade, kind text not null check(kind in ('day','forfeit')), day int not null check(day between 1 and 365), path text, bytes bigint not null default 0, speed int not null default 1, text text, at timestamptz not null default now(), primary key(player,kind,day));
create table if not exists forfeits(player uuid not null references players on delete cascade, day int not null, text text not null, primary key(player,day));
create table if not exists pool(id uuid primary key default gen_random_uuid(), text text not null, at timestamptz not null default now());
create table if not exists sent(player uuid not null references players on delete cascade, day int not null, slot text not null, at timestamptz not null default now(), primary key(player,day,slot));
alter table config enable row level security; alter table players enable row level security; alter table tokens enable row level security;
alter table subs enable row level security; alter table uploads enable row level security; alter table posts enable row level security;
alter table forfeits enable row level security; alter table pool enable row level security; alter table sent enable row level security;
