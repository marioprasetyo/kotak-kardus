#!/usr/bin/env bash
# Throwaway database with the roles and interfaces used by our policies.
set -eu
cd "$(dirname "$0")/.."
db=$(docker run --rm -d -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16-alpine)
trap 'docker stop "$db" >/dev/null' EXIT
until docker exec "$db" pg_isready -U postgres -h 127.0.0.1 >/dev/null; do sleep .25; done
sql(){ docker exec -i "$db" psql -v ON_ERROR_STOP=1 -qU postgres; }
sql <<'SQL'
create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key);
insert into auth.users values ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000002');
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid$$;
create function auth.jwt() returns jsonb language sql stable as $$select current_setting('request.jwt.claims',true)::jsonb$$;
create schema storage;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
grant usage on schema auth,storage to authenticated,anon;
grant all on storage.objects to authenticated,anon;
SQL
for f in migrations/*.sql; do if test -f "$f";then sql < "$f";fi;done
sql < tests/ownership.sql
