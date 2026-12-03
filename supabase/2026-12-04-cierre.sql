-- 2026-12-04: el día cierra a las 00:00 (antes 00:15). Solo cambia funciones, no toca filas.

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
