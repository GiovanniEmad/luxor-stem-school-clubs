create schema if not exists school;
revoke all on schema school from public;
create table if not exists school.clubs (
 id text primary key, name text not null, about text not null, icon integer not null, sample int not null default 0,
 rowid bigint generated always as identity
);
create unique index if not exists clubname on school.clubs(lower(name));
create table if not exists school.members (
 id text primary key, name text not null, email text not null unique, password_hash text not null, school text not null,
 grade text not null, created bigint not null, membership text references school.clubs(id) on delete set null
);
create table if not exists school.sessions (
 token text primary key, member text not null references school.members(id) on delete cascade, expires bigint not null
);
create table if not exists school.limits (bucket text primary key,attempts int not null,expires bigint not null);
create table if not exists school.roles (
 member text not null references school.members(id) on delete cascade,
 role text not null check(role in ('vp','head','vice')), club text references school.clubs(id) on delete cascade,
 check ((role='vp' and club is null) or (role<>'vp' and club is not null)), unique(member,club)
);
create unique index if not exists one_vp on school.roles(role) where role='vp';
create unique index if not exists one_head on school.roles(club) where role='head';
create table if not exists school.posts (
 id text primary key, club text not null references school.clubs(id) on delete cascade,
 title text not null, body text not null, category text not null,cover text not null, link text not null,
 event_at text not null, venue text not null, author text not null references school.members(id),
 created bigint not null,sample int not null default 0,attachment text not null default '',filename text not null default ''
);
create table if not exists school.bookmarks (
 member text not null references school.members(id) on delete cascade,
 post text not null references school.posts(id) on delete cascade,primary key(member,post)
);
create table if not exists school.setup(id text primary key);
create table if not exists school.media(id text primary key, content bytea not null, mime text not null);
create index if not exists session_expiry on school.sessions(expires);
create index if not exists post_list on school.posts(sample,created desc);
create index if not exists membership_index on school.members(membership);
create index if not exists post_attachments on school.posts(attachment) where attachment<>'';
revoke all on all tables in schema school from public;
alter table school.members enable row level security;
alter table school.setup enable row level security;
alter table school.roles enable row level security;
alter table school.clubs enable row level security;
alter table school.sessions enable row level security;
alter table school.media enable row level security;
alter table school.bookmarks enable row level security;
alter table school.posts enable row level security;
alter table school.limits enable row level security;
