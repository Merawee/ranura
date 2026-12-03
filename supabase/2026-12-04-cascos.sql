-- 2026-12-04: cascos nuevos. Antes de ejecutar: copia de scores + players en backups/.
-- Solo ensancha la columna avatar y sube el tope de las dos RPC; no borra nada.
alter table public.players alter column avatar type integer;
alter table public.scores alter column avatar type integer;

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

create or replace function public.submit_score(p_id uuid, p_secret text, p_track text, p_time integer, p_car integer, p_avatar integer, p_ghost jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v public.players;
begin
  select * into v from public.players where id = p_id;
  if not found then return json_build_object('ok', false, 'error', 'noplayer'); end if;
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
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
  values (p_track, p_id, v.name, p_time, greatest(0, least(coalesce(p_car, 0), 255)), greatest(0, least(coalesce(p_avatar, 0), 2000000)), p_ghost, now())
  on conflict (track, player_id) do update
    set time_ms = excluded.time_ms, car = excluded.car, avatar = excluded.avatar, ghost = excluded.ghost, name = excluded.name, updated_at = now()
    where public.scores.time_ms > excluded.time_ms;
  return (select (public.player_rank(p_track, p_id)::jsonb || '{"ok":true}'::jsonb)::json);
end $$;
