-- Ranura: jugadores y récords del mapa de cada día (se guardan para siempre). Ejecutar una vez en el proyecto Supabase.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.players (
  id uuid primary key,
  name text not null,
  secret_hash text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists players_name_lower on public.players (lower(name));

create table if not exists public.scores (
  track text not null,
  player_id uuid not null references public.players(id) on delete cascade,
  name text not null,
  time_ms integer not null check (time_ms between 5000 and 600000),
  car smallint not null default 0,
  ghost jsonb,
  updated_at timestamptz not null default now(),
  primary key (track, player_id)
);
alter table public.players add column if not exists avatar smallint not null default 0;
alter table public.scores add column if not exists avatar smallint not null default 0;
create index if not exists scores_track_time on public.scores (track, time_ms, updated_at);

alter table public.players enable row level security;   -- sin políticas: nadie lee secretos
alter table public.scores enable row level security;
drop policy if exists "scores readable" on public.scores;
create policy "scores readable" on public.scores for select to anon, authenticated using (true);
revoke insert, update, delete on public.scores from anon, authenticated;
revoke all on public.players from anon, authenticated;

create or replace function public._hash(p text) returns text language sql immutable
set search_path = public, extensions as $$ select encode(extensions.digest(p, 'sha256'), 'hex') $$;

drop function if exists public.register_player(uuid, text, text);
drop function if exists public.submit_score(uuid, text, text, integer, integer, jsonb);

-- Registro o cambio de nombre/avatar (nombres únicos sin distinguir mayúsculas)
create or replace function public.register_player(p_id uuid, p_secret text, p_name text, p_avatar integer default 0)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v public.players;
begin
  p_name := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  if p_name !~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.\-]{3,16}$' or length(coalesce(p_secret, '')) < 32 then
    return json_build_object('ok', false, 'error', 'invalid');
  end if;
  select * into v from public.players where id = p_id;
  if exists (select 1 from public.players where lower(name) = lower(p_name) and id <> p_id) then
    return json_build_object('ok', false, 'error', 'taken');
  end if;
  if v.id is not null then
    if v.secret_hash <> public._hash(p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
    update public.players set name = p_name, avatar = greatest(0, least(coalesce(p_avatar, 0), 255)) where id = p_id;
    update public.scores set name = p_name, avatar = greatest(0, least(coalesce(p_avatar, 0), 255)) where player_id = p_id;
  else
    insert into public.players (id, name, secret_hash, avatar) values (p_id, p_name, public._hash(p_secret), greatest(0, least(coalesce(p_avatar, 0), 255)));
  end if;
  return json_build_object('ok', true);
exception when unique_violation then
  return json_build_object('ok', false, 'error', 'taken');
end $$;

create or replace function public.player_rank(p_track text, p_id uuid)
returns json language sql stable security definer set search_path = public as $$
  with me as (select time_ms, updated_at from public.scores where track = p_track and player_id = p_id)
  select case when (select count(*) from me) = 0 then
    json_build_object('rank', null, 'total', (select count(*) from public.scores where track = p_track))
  else json_build_object(
    'rank', 1 + (select count(*) from public.scores s, me where s.track = p_track and (s.time_ms < me.time_ms or (s.time_ms = me.time_ms and s.updated_at < me.updated_at))),
    'total', (select count(*) from public.scores where track = p_track),
    'best', (select time_ms from me))
  end
$$;

-- Id de la clasificación de cada día (igual que trackId en js/maps.js)
create or replace function public.day_track(d date) returns text language sql immutable as $$
  select case when d = date '2026-12-03' then 'm1' else 'd' || to_char(d, 'YYYYMMDD') end
$$;

-- Guarda el tiempo solo si mejora el récord del jugador en ese circuito
create or replace function public.submit_score(p_id uuid, p_secret text, p_track text, p_time integer, p_car integer, p_avatar integer, p_ghost jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v public.players;
begin
  select * into v from public.players where id = p_id;
  if not found then return json_build_object('ok', false, 'error', 'noplayer'); end if;
  if v.secret_hash <> public._hash(p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  -- solo el mapa del día (hora de España); 15 min de margen tras medianoche para quien iba corriendo
  if p_track <> public.day_track((now() at time zone 'Europe/Madrid')::date)
     and not (p_track = public.day_track((now() at time zone 'Europe/Madrid')::date - 1)
              and (now() at time zone 'Europe/Madrid')::time < time '00:15') then
    return json_build_object('ok', false, 'error', 'track');
  end if;
  if p_time < 8000 or p_time > 600000 then return json_build_object('ok', false, 'error', 'time'); end if;
  if p_ghost is null or jsonb_typeof(p_ghost) <> 'array' or length(p_ghost::text) > 90000 then
    return json_build_object('ok', false, 'error', 'ghost');
  end if;
  insert into public.scores (track, player_id, name, time_ms, car, avatar, ghost, updated_at)
  values (p_track, p_id, v.name, p_time, greatest(0, least(coalesce(p_car, 0), 255)), greatest(0, least(coalesce(p_avatar, 0), 255)), p_ghost, now())
  on conflict (track, player_id) do update
    set time_ms = excluded.time_ms, car = excluded.car, avatar = excluded.avatar, ghost = excluded.ghost, name = excluded.name, updated_at = now()
    where public.scores.time_ms > excluded.time_ms;
  return (select (public.player_rank(p_track, p_id)::jsonb || '{"ok":true}'::jsonb)::json);
end $$;

-- Liga semanal (2026-12-03): el 1.º de cada día suma un punto. Devuelve el ganador de cada
-- día de la semana que empieza en p_start (bloques de 7 días desde el 2026-12-03, en js/maps.js).
-- Un día se da por cerrado a las 00:15 del siguiente (el margen de submit_score). Solo lee.
create or replace function public.week_board(p_start date)
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object(
    'day', d.d, 'closed', (now() at time zone 'Europe/Madrid') >= (d.d + 1) + time '00:15',
    'player_id', w.player_id, 'name', coalesce(p.name, w.name), 'avatar', coalesce(p.avatar, w.avatar), 'time_ms', w.time_ms
  ) order by d.d), '[]'::json)
  from (select (p_start + i)::date as d from generate_series(0, 6) i) d
  cross join lateral (
    select s.player_id, s.name, s.avatar, s.time_ms from public.scores s
    where s.track = public.day_track(d.d) order by s.time_ms, s.updated_at limit 1) w
  left join public.players p on p.id = w.player_id
  where d.d <= (now() at time zone 'Europe/Madrid')::date
$$;
revoke all on function public.week_board(date) from public;
grant execute on function public.week_board(date) to anon, authenticated;

revoke all on function public.register_player(uuid, text, text, integer) from public;
revoke all on function public.submit_score(uuid, text, text, integer, integer, integer, jsonb) from public;
revoke all on function public.player_rank(text, uuid) from public;
revoke all on function public._hash(text) from public, anon, authenticated;
grant execute on function public.register_player(uuid, text, text, integer) to anon, authenticated;
grant execute on function public.submit_score(uuid, text, text, integer, integer, integer, jsonb) to anon, authenticated;
grant execute on function public.player_rank(text, uuid) to anon, authenticated;

-- Migración 2026-12-03: los circuitos del día pasan a ser los mapas 1 y 2
update public.scores set track = 'm1' where track = '2026-12-03-sprint';
update public.scores set track = 'm2' where track = '2026-12-03-pro';
