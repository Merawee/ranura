-- 2026-12-05: Gran Premio del fin de semana, divisiones de la liga semanal y duelos 1 contra 1.
-- Solo añade (funciones nuevas, una tabla nueva) y amplía submit_score: no borra ni cambia filas de scores/players/saves.
-- Hacer antes copia de scores + players + saves en backups/.

-- ---------- Gran Premio: id 'gp' + fecha del sábado (hora de España); se corre sábado y domingo ----------
create or replace function public.gp_track() returns text language sql stable as $$
  select case
    when extract(isodow from (now() at time zone 'Europe/Madrid')::date) = 6 then 'gp' || to_char((now() at time zone 'Europe/Madrid')::date, 'YYYYMMDD')
    when extract(isodow from (now() at time zone 'Europe/Madrid')::date) = 7 then 'gp' || to_char((now() at time zone 'Europe/Madrid')::date - 1, 'YYYYMMDD')
    else null end
$$;

-- submit_score: acepta también el Gran Premio del fin de semana en curso (los fantasmas de 5 vueltas son más largos: 160 KB)
create or replace function public.submit_score(p_id uuid, p_secret text, p_track text, p_time integer, p_car integer, p_avatar integer, p_ghost jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v public.players;
begin
  select * into v from public.players where id = p_id;
  if not found then return json_build_object('ok', false, 'error', 'noplayer'); end if;
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  -- solo el mapa del día (hora de España; el día cierra a las 00:00) o el Gran Premio del fin de semana
  if p_track <> public.day_track((now() at time zone 'Europe/Madrid')::date) and (public.gp_track() is null or p_track <> public.gp_track()) then
    return json_build_object('ok', false, 'error', 'track');
  end if;
  if p_time < 8000 or p_time > 600000 then return json_build_object('ok', false, 'error', 'time'); end if;
  if p_ghost is null or jsonb_typeof(p_ghost) <> 'array' or length(p_ghost::text) > (case when p_track like 'gp%' then 240000 else 90000 end) then
    return json_build_object('ok', false, 'error', 'ghost');
  end if;
  insert into public.scores (track, player_id, name, time_ms, car, avatar, ghost, updated_at)
  values (p_track, p_id, v.name, p_time, greatest(0, least(coalesce(p_car, 0), 255)), greatest(0, least(coalesce(p_avatar, 0), 2000000)), p_ghost, now())
  on conflict (track, player_id) do update
    set time_ms = excluded.time_ms, car = excluded.car, avatar = excluded.avatar, ghost = excluded.ghost, name = excluded.name, updated_at = now()
    where public.scores.time_ms > excluded.time_ms;
  return (select (public.player_rank(p_track, p_id)::jsonb || '{"ok":true}'::jsonb)::json);
end $$;

-- ---------- Divisiones (bronce, plata, oro, diamante) ----------
-- La división de cada jugador en una semana la guarda su progreso: saves.data.divs[inicio de semana] (o data.div, o bronce).
-- Los 5 primeros de cada día de la semana entre los jugadores de esa división. Solo lectura.
create or replace function public.player_div(p_id uuid, p_start date) returns text language sql stable security definer set search_path = public as $$
  select coalesce(s.data->'divs'->>to_char(p_start, 'YYYY-MM-DD'), s.data->>'div', 'bronce') from public.saves s where s.player_id = p_id
  union all select 'bronce' limit 1
$$;
create or replace function public.week_top_div(p_start date, p_div text)
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object(
    'day', d.d, 'closed', (now() at time zone 'Europe/Madrid') >= (d.d + 1) + time '00:00', 'pos', w.pos,
    'player_id', w.player_id, 'name', coalesce(p.name, w.name), 'avatar', coalesce(p.avatar, w.avatar), 'time_ms', w.time_ms
  ) order by d.d, w.pos), '[]'::json)
  from (select (p_start + i)::date as d from generate_series(0, 6) i) d
  cross join lateral (
    select s.player_id, s.name, s.avatar, s.time_ms, row_number() over (order by s.time_ms, s.updated_at) as pos
    from public.scores s where s.track = public.day_track(d.d) and public.player_div(s.player_id, p_start) = p_div
    order by s.time_ms, s.updated_at limit 5) w
  left join public.players p on p.id = w.player_id
  where d.d <= (now() at time zone 'Europe/Madrid')::date
$$;
revoke all on function public.week_top_div(date, text) from public;
grant execute on function public.week_top_div(date, text) to anon, authenticated;
revoke all on function public.player_div(uuid, date) from public, anon, authenticated;

-- perfil público: también el título y la división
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
    'fav', s.data->'fav',
    'cust', s.data->'cust'->(s.data->>'fav'),
    'title', s.data->>'title',
    'div', coalesce(s.data->>'div', 'bronce'),
    'duelW', coalesce((s.data->'duelS'->>'w')::int, 0), 'duelL', coalesce((s.data->'duelS'->>'l')::int, 0),
    'days', (select count(*) from public.scores sc where sc.player_id = p.id and sc.track not like 'gp%'))
  from public.players p left join public.saves s on s.player_id = p.id
  where p.id = p_id
$$;

-- ---------- Duelos 1 contra 1 (mapas exclusivos, 2 vueltas largas; con o sin apuesta de oro) ----------
-- Flujo: duel_open (el servidor elige la semilla) → el creador corre → duel_post (tiempo y fantasma; queda 'open')
-- → otro jugador duel_accept (queda 'taken' 15 min) → corre contra el fantasma → duel_finish (queda 'done').
-- Las monedas las mueve el cliente (como todo el progreso): apuesta al crear/aceptar, el doble al ganar, devolución en empate o caducidad.
create table if not exists public.duels (
  id bigserial primary key,
  seed text not null,
  bet integer not null default 0 check (bet between 0 and 5000),
  target text,                                   -- nombre (en minúsculas) del rival retado, o null = abierto a todos
  a_id uuid not null references public.players(id) on delete cascade,
  a_name text not null, a_avatar integer not null default 0, a_car integer not null default 0,
  a_time integer, a_ghost jsonb,
  b_id uuid references public.players(id) on delete set null,
  b_name text, b_avatar integer, b_car integer, b_time integer, b_ghost jsonb,
  status text not null default 'creating' check (status in ('creating', 'open', 'taken', 'done', 'expired')),
  winner uuid,
  a_seen boolean not null default false,
  created_at timestamptz not null default now(),
  taken_at timestamptz,
  done_at timestamptz
);
create index if not exists duels_status on public.duels (status, created_at);
create index if not exists duels_a on public.duels (a_id, created_at);
create index if not exists duels_b on public.duels (b_id, created_at);
alter table public.duels enable row level security;   -- sin políticas: solo por RPC
revoke all on public.duels from anon, authenticated;

-- limpieza perezosa: creaciones abandonadas (15 min), aceptaciones abandonadas (15 min) y duelos abiertos sin rival (48 h)
create or replace function public._duel_tidy() returns void language sql security definer set search_path = public as $$
  delete from public.duels where status = 'creating' and created_at < now() - interval '15 minutes';
  update public.duels set status = 'open', b_id = null, b_name = null, b_avatar = null, b_car = null, taken_at = null
    where status = 'taken' and taken_at < now() - interval '15 minutes';
  update public.duels set status = 'expired', done_at = now() where status = 'open' and created_at < now() - interval '48 hours';
$$;
revoke all on function public._duel_tidy() from public, anon, authenticated;

create or replace function public.duel_open(p_id uuid, p_secret text, p_bet integer, p_target text default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v public.players; d public.duels; t text;
begin
  select * into v from public.players where id = p_id;
  if not found then return json_build_object('ok', false, 'error', 'noplayer'); end if;
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  if p_bet is null or p_bet < 0 or p_bet > 5000 then return json_build_object('ok', false, 'error', 'bet'); end if;
  perform public._duel_tidy();
  if (select count(*) from public.duels where a_id = p_id and status in ('creating', 'open')) >= 5 then
    return json_build_object('ok', false, 'error', 'toomany');
  end if;
  t := nullif(lower(btrim(coalesce(p_target, ''))), '');
  if t is not null and not exists (select 1 from public.players where lower(name) = t) then
    return json_build_object('ok', false, 'error', 'notarget');
  end if;
  if t = lower(v.name) then return json_build_object('ok', false, 'error', 'self'); end if;
  insert into public.duels (seed, bet, target, a_id, a_name, a_avatar) values ('duel-' || encode(extensions.gen_random_bytes(6), 'hex'), p_bet, t, p_id, v.name, v.avatar)
  returning * into d;
  return json_build_object('ok', true, 'id', d.id, 'seed', d.seed, 'bet', d.bet, 'target', d.target);
end $$;

create or replace function public.duel_post(p_id uuid, p_secret text, p_duel bigint, p_time integer, p_ghost jsonb, p_car integer, p_avatar integer)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare d public.duels;
begin
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  select * into d from public.duels where id = p_duel and a_id = p_id for update;
  if not found or d.status <> 'creating' then return json_build_object('ok', false, 'error', 'state'); end if;
  if p_time is null or p_time < 8000 or p_time > 600000 then return json_build_object('ok', false, 'error', 'time'); end if;
  if p_ghost is null or jsonb_typeof(p_ghost) <> 'array' or length(p_ghost::text) > 240000 then return json_build_object('ok', false, 'error', 'ghost'); end if;
  update public.duels set status = 'open', a_time = p_time, a_ghost = p_ghost, a_car = greatest(0, least(coalesce(p_car, 0), 255)),
    a_avatar = greatest(0, least(coalesce(p_avatar, 0), 2000000)), created_at = now() where id = p_duel;
  return json_build_object('ok', true, 'id', p_duel);
end $$;

-- el creador se arrepiente antes de terminar o mientras nadie ha aceptado
create or replace function public.duel_cancel(p_id uuid, p_secret text, p_duel bigint)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare d public.duels;
begin
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  select * into d from public.duels where id = p_duel and a_id = p_id for update;
  if not found or d.status not in ('creating', 'open') then return json_build_object('ok', false, 'error', 'state'); end if;
  delete from public.duels where id = p_duel;
  return json_build_object('ok', true, 'bet', d.bet);
end $$;

-- lista para un jugador: duelos abiertos de otros (públicos o dirigidos a él), los suyos y los resultados por cobrar
create or replace function public.duel_list(p_id uuid, p_secret text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v public.players;
begin
  select * into v from public.players where id = p_id;
  if not found then return json_build_object('ok', false, 'error', 'noplayer'); end if;
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  perform public._duel_tidy();
  return json_build_object('ok', true,
    'open', (select coalesce(json_agg(json_build_object('id', d.id, 'bet', d.bet, 'name', d.a_name, 'avatar', d.a_avatar, 'car', d.a_car, 'time', d.a_time, 'target', d.target, 'at', d.created_at) order by d.created_at desc), '[]'::json)
      from public.duels d where d.status = 'open' and d.a_id <> p_id and (d.target is null or d.target = lower(v.name))),
    'mine', (select coalesce(json_agg(json_build_object('id', d.id, 'bet', d.bet, 'status', d.status, 'target', d.target, 'time', d.a_time,
        'rival', case when d.b_id is not null then d.b_name end, 'rivalTime', d.b_time, 'rivalAvatar', d.b_avatar, 'rivalCar', d.b_car,
        'won', case when d.status = 'done' then d.winner = p_id end, 'draw', d.status = 'done' and d.winner is null, 'seen', d.a_seen, 'at', d.created_at) order by d.created_at desc), '[]'::json)
      from public.duels d where d.a_id = p_id and d.status in ('open', 'taken', 'done', 'expired') and (d.status <> 'done' or d.done_at > now() - interval '7 days') and (d.status <> 'expired' or not d.a_seen)),
    'played', (select coalesce(json_agg(json_build_object('id', d.id, 'bet', d.bet, 'name', d.a_name, 'avatar', d.a_avatar, 'time', d.a_time, 'myTime', d.b_time,
        'won', d.winner = p_id, 'draw', d.winner is null, 'at', d.done_at) order by d.done_at desc), '[]'::json)
      from public.duels d where d.b_id = p_id and d.status = 'done' and d.done_at > now() - interval '7 days'));
end $$;

create or replace function public.duel_accept(p_id uuid, p_secret text, p_duel bigint)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v public.players; d public.duels;
begin
  select * into v from public.players where id = p_id;
  if not found then return json_build_object('ok', false, 'error', 'noplayer'); end if;
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  perform public._duel_tidy();
  select * into d from public.duels where id = p_duel for update;
  if not found or d.status <> 'open' or d.a_id = p_id or (d.target is not null and d.target <> lower(v.name)) then
    return json_build_object('ok', false, 'error', 'state');
  end if;
  update public.duels set status = 'taken', b_id = p_id, b_name = v.name, b_avatar = v.avatar, taken_at = now() where id = p_duel;
  return json_build_object('ok', true, 'id', d.id, 'seed', d.seed, 'bet', d.bet, 'name', d.a_name, 'avatar', d.a_avatar, 'car', d.a_car, 'time', d.a_time, 'ghost', d.a_ghost);
end $$;

-- el que aceptó se va sin terminar: el duelo vuelve a estar abierto
create or replace function public.duel_release(p_id uuid, p_secret text, p_duel bigint)
returns json language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  update public.duels set status = 'open', b_id = null, b_name = null, b_avatar = null, b_car = null, taken_at = null where id = p_duel and b_id = p_id and status = 'taken';
  return json_build_object('ok', found);
end $$;

create or replace function public.duel_finish(p_id uuid, p_secret text, p_duel bigint, p_time integer, p_ghost jsonb, p_car integer, p_avatar integer)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare d public.duels; w uuid;
begin
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  select * into d from public.duels where id = p_duel and b_id = p_id for update;
  if not found or d.status <> 'taken' then return json_build_object('ok', false, 'error', 'state'); end if;
  if p_time is null or p_time < 8000 or p_time > 600000 then return json_build_object('ok', false, 'error', 'time'); end if;
  if p_ghost is null or jsonb_typeof(p_ghost) <> 'array' or length(p_ghost::text) > 240000 then return json_build_object('ok', false, 'error', 'ghost'); end if;
  w := case when p_time < d.a_time then p_id when p_time > d.a_time then d.a_id else null end;
  update public.duels set status = 'done', b_time = p_time, b_ghost = p_ghost, b_car = greatest(0, least(coalesce(p_car, 0), 255)),
    b_avatar = greatest(0, least(coalesce(p_avatar, 0), 2000000)), winner = w, done_at = now() where id = p_duel;
  return json_build_object('ok', true, 'won', w = p_id, 'draw', w is null, 'rivalTime', d.a_time, 'bet', d.bet, 'name', d.a_name);
end $$;

-- el creador ya ha visto (y cobrado) el resultado o la caducidad
create or replace function public.duel_ack(p_id uuid, p_secret text, p_duel bigint)
returns json language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  update public.duels set a_seen = true where id = p_duel and a_id = p_id and status in ('done', 'expired');
  return json_build_object('ok', found);
end $$;

revoke all on function public.duel_open(uuid, text, integer, text) from public;
revoke all on function public.duel_post(uuid, text, bigint, integer, jsonb, integer, integer) from public;
revoke all on function public.duel_cancel(uuid, text, bigint) from public;
revoke all on function public.duel_list(uuid, text) from public;
revoke all on function public.duel_accept(uuid, text, bigint) from public;
revoke all on function public.duel_release(uuid, text, bigint) from public;
revoke all on function public.duel_finish(uuid, text, bigint, integer, jsonb, integer, integer) from public;
revoke all on function public.duel_ack(uuid, text, bigint) from public;
grant execute on function public.duel_open(uuid, text, integer, text) to anon, authenticated;
grant execute on function public.duel_post(uuid, text, bigint, integer, jsonb, integer, integer) to anon, authenticated;
grant execute on function public.duel_cancel(uuid, text, bigint) to anon, authenticated;
grant execute on function public.duel_list(uuid, text) to anon, authenticated;
grant execute on function public.duel_accept(uuid, text, bigint) to anon, authenticated;
grant execute on function public.duel_release(uuid, text, bigint) to anon, authenticated;
grant execute on function public.duel_finish(uuid, text, bigint, integer, jsonb, integer, integer) to anon, authenticated;
grant execute on function public.duel_ack(uuid, text, bigint) to anon, authenticated;
