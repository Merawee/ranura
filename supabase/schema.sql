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
-- 2026-12-04: cascos con millones de combinaciones (ids hasta ~1,4 M): avatar pasa a integer (solo ensancha, no borra nada)
alter table public.players alter column avatar type integer;
alter table public.scores alter column avatar type integer;
create index if not exists scores_track_time on public.scores (track, time_ms, updated_at);

alter table public.players enable row level security;   -- sin políticas: nadie lee secretos
alter table public.scores enable row level security;
drop policy if exists "scores readable" on public.scores;
create policy "scores readable" on public.scores for select to anon, authenticated using (true);
revoke insert, update, delete on public.scores from anon, authenticated;
revoke all on public.players from anon, authenticated;

create or replace function public._hash(p text) returns text language sql immutable
set search_path = public, extensions as $$ select encode(extensions.digest(p, 'sha256'), 'hex') $$;

-- Cuentas (2026-12-03): se entra con solo el nombre (decisión del usuario: sin contraseña).
-- Cada dispositivo que entra en una cuenta añade su secreto a player_keys; el progreso
-- (monedas, garaje, XP…) se guarda en saves.data con un número de revisión.
create table if not exists public.player_keys (
  player_id uuid not null references public.players(id) on delete cascade,
  secret_hash text not null,
  created_at timestamptz not null default now(),
  primary key (player_id, secret_hash)
);
create table if not exists public.saves (
  player_id uuid primary key references public.players(id) on delete cascade,
  data jsonb not null,
  rev integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.player_keys enable row level security;   -- sin políticas: solo por RPC
alter table public.saves enable row level security;
revoke all on public.player_keys from anon, authenticated;
revoke all on public.saves from anon, authenticated;

-- ¿Este secreto vale para este jugador? (el del registro o el de cualquier dispositivo que entró)
create or replace function public._auth(p_id uuid, p_secret text) returns boolean language sql stable security definer
set search_path = public, extensions as $$
  select exists (select 1 from public.players where id = p_id and secret_hash = public._hash(coalesce(p_secret, '')))
      or exists (select 1 from public.player_keys where player_id = p_id and secret_hash = public._hash(coalesce(p_secret, '')))
$$;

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
    if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
    update public.players set name = p_name, avatar = greatest(0, least(coalesce(p_avatar, 0), 2000000)) where id = p_id;
    update public.scores set name = p_name, avatar = greatest(0, least(coalesce(p_avatar, 0), 2000000)) where player_id = p_id;
  else
    insert into public.players (id, name, secret_hash, avatar) values (p_id, p_name, public._hash(p_secret), greatest(0, least(coalesce(p_avatar, 0), 2000000)));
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
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  -- solo el mapa del día (hora de España). Desde el 2026-12-04 sin margen: el día cierra a las 00:00
  if p_track <> public.day_track((now() at time zone 'Europe/Madrid')::date) then
    return json_build_object('ok', false, 'error', 'track');
  end if;
  if p_time < 8000 or p_time > 600000 then return json_build_object('ok', false, 'error', 'time'); end if;
  if p_ghost is null or jsonb_typeof(p_ghost) <> 'array' or length(p_ghost::text) > 90000 then
    return json_build_object('ok', false, 'error', 'ghost');
  end if;
  insert into public.scores (track, player_id, name, time_ms, car, avatar, ghost, updated_at)
  values (p_track, p_id, v.name, p_time, greatest(0, least(coalesce(p_car, 0), 255)), greatest(0, least(coalesce(p_avatar, 0), 2000000)), p_ghost, now())
  on conflict (track, player_id) do update
    set time_ms = excluded.time_ms, car = excluded.car, avatar = excluded.avatar, ghost = excluded.ghost, name = excluded.name, updated_at = now()
    where public.scores.time_ms > excluded.time_ms;
  return (select (public.player_rank(p_track, p_id)::jsonb || '{"ok":true}'::jsonb)::json);
end $$;

-- Liga semanal (2026-12-03): el 1.º de cada día suma un punto. Devuelve el ganador de cada
-- día de la semana que empieza en p_start (bloques de 7 días desde el 2026-12-03, en js/maps.js).
-- Un día se da por cerrado a las 00:00 del siguiente (desde el 2026-12-04; antes 00:15). Solo lee.
create or replace function public.week_board(p_start date)
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object(
    'day', d.d, 'closed', (now() at time zone 'Europe/Madrid') >= (d.d + 1) + time '00:00',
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

-- Entrar en una cuenta existente con solo su nombre: el dispositivo queda autorizado
create or replace function public.login_by_name(p_name text, p_secret text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v public.players; s public.saves;
begin
  if length(coalesce(p_secret, '')) < 32 then return json_build_object('ok', false, 'error', 'invalid'); end if;
  select * into v from public.players where lower(name) = lower(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')));
  if not found then return json_build_object('ok', false, 'error', 'none'); end if;
  insert into public.player_keys (player_id, secret_hash) values (v.id, public._hash(p_secret)) on conflict do nothing;
  -- como mucho 50 dispositivos por cuenta: se olvidan los más antiguos
  delete from public.player_keys k where k.player_id = v.id and k.secret_hash not in
    (select secret_hash from public.player_keys where player_id = v.id order by created_at desc limit 50);
  select * into s from public.saves where player_id = v.id;
  return json_build_object('ok', true, 'id', v.id, 'name', v.name, 'avatar', v.avatar, 'data', s.data, 'rev', coalesce(s.rev, 0));
end $$;

create or replace function public.load_progress(p_id uuid, p_secret text)
returns json language plpgsql stable security definer set search_path = public, extensions as $$
declare s public.saves;
begin
  if not exists (select 1 from public.players where id = p_id) then return json_build_object('ok', false, 'error', 'noplayer'); end if;
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  select * into s from public.saves where player_id = p_id;
  return json_build_object('ok', true, 'data', s.data, 'rev', coalesce(s.rev, 0));
end $$;

-- Guarda el progreso solo si parte de la última revisión; si no, devuelve la del servidor para mezclar
create or replace function public.save_progress(p_id uuid, p_secret text, p_data jsonb, p_base integer)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s public.saves;
begin
  if not exists (select 1 from public.players where id = p_id) then return json_build_object('ok', false, 'error', 'noplayer'); end if;
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or length(p_data::text) > 400000 then
    return json_build_object('ok', false, 'error', 'size');
  end if;
  select * into s from public.saves where player_id = p_id for update;
  if found and s.rev > coalesce(p_base, 0) then
    return json_build_object('ok', false, 'error', 'conflict', 'data', s.data, 'rev', s.rev);
  end if;
  insert into public.saves (player_id, data, rev, updated_at) values (p_id, p_data, coalesce(s.rev, 0) + 1, now())
  on conflict (player_id) do update set data = excluded.data, rev = excluded.rev, updated_at = now();
  return json_build_object('ok', true, 'rev', coalesce(s.rev, 0) + 1);
end $$;

revoke all on function public._auth(uuid, text) from public, anon, authenticated;
revoke all on function public.login_by_name(text, text) from public;
revoke all on function public.load_progress(uuid, text) from public;
revoke all on function public.save_progress(uuid, text, jsonb, integer) from public;
grant execute on function public.login_by_name(text, text) to anon, authenticated;
grant execute on function public.load_progress(uuid, text) to anon, authenticated;
grant execute on function public.save_progress(uuid, text, jsonb, integer) to anon, authenticated;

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

-- Liga semanal con puntos (2026-12-03): los 5 primeros de cada día (pos 1–5) de una semana.
-- Solo lectura; el cliente da 5/3/2/1/0 puntos. week_board se queda por compatibilidad.
create or replace function public.week_top(p_start date)
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object(
    'day', d.d, 'closed', (now() at time zone 'Europe/Madrid') >= (d.d + 1) + time '00:00', 'pos', w.pos,
    'player_id', w.player_id, 'name', coalesce(p.name, w.name), 'avatar', coalesce(p.avatar, w.avatar), 'time_ms', w.time_ms
  ) order by d.d, w.pos), '[]'::json)
  from (select (p_start + i)::date as d from generate_series(0, 6) i) d
  cross join lateral (
    select s.player_id, s.name, s.avatar, s.time_ms, row_number() over (order by s.time_ms, s.updated_at) as pos
    from public.scores s where s.track = public.day_track(d.d) order by s.time_ms, s.updated_at limit 5) w
  left join public.players p on p.id = w.player_id
  where d.d <= (now() at time zone 'Europe/Madrid')::date
$$;
revoke all on function public.week_top(date) from public;
grant execute on function public.week_top(date) to anon, authenticated;
-- 2026-12-04: perfil público de un jugador (solo lectura). Devuelve estadísticas y el vehículo
-- favorito con su personalización; nunca secretos ni el resto del progreso.
create or replace function public.public_profile(p_id uuid)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'ok', true, 'name', p.name, 'avatar', p.avatar, 'since', p.created_at,
    'xp', coalesce((s.data->>'xp')::int, 0),
    'races', coalesce((s.data->>'races')::int, 0),
    'cups', coalesce(s.data->'cups', '[0,0,0]'::jsonb),
    'meds', coalesce(s.data->'meds', '[0,0,0]'::jsonb),
    'weekWins', coalesce((s.data->>'weekWins')::int, 0),
    'owned', coalesce(s.data->'owned', '[]'::jsonb),
    'fav', coalesce(s.data->'fav', s.data->'veh'),
    'cust', s.data->'cust'->(coalesce(s.data->>'fav', s.data->>'veh')),
    'days', (select count(*) from public.scores sc where sc.player_id = p.id))
  from public.players p left join public.saves s on s.player_id = p.id
  where p.id = p_id
$$;
revoke all on function public.public_profile(uuid) from public;
grant execute on function public.public_profile(uuid) to anon, authenticated;
