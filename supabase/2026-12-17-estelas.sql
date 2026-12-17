-- 2026-12-17, a petición del usuario: los fantasmas salían con la estela por defecto de su vehículo,
-- no con la que llevaba el jugador en esa carrera. Ahora cada récord guarda su estela.
-- Solo añade columnas y funciones (no toca ninguna fila). Copia previa: backups/scores-2026-12-17-estelas.json
alter table public.scores add column if not exists trail text;
alter table public.mode_scores add column if not exists trail text;
alter table public.duels add column if not exists a_trail text;

-- Estela de una marca ya enviada. Solo cambia la fila si su tiempo es exactamente el de esa carrera
-- (así una marca vieja nunca se queda con la estela de una carrera peor).
-- p_board: id del mapa (scores), sv…/fp… (mode_scores) o 'duel:<id>' (el creador del duelo).
create or replace function public.set_trail(p_id uuid, p_secret text, p_board text, p_time integer, p_trail text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare tr text := nullif(p_trail, '');
begin
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  if tr is not null and (length(tr) > 32 or tr !~ '^[a-z0-9_]+$') then return json_build_object('ok', false, 'error', 'trail'); end if;
  if p_board like 'duel:%' then
    update public.duels set a_trail = tr where id = substring(p_board from 6)::bigint and a_id = p_id and a_time = p_time;
  elsif p_board ~ '^(sv|fp)[0-9]{8}$' then
    update public.mode_scores set trail = tr where board = p_board and player_id = p_id and value = p_time;
  else
    update public.scores set trail = tr where track = p_board and player_id = p_id and time_ms = p_time;
  end if;
  return json_build_object('ok', found);
end $$;
revoke all on function public.set_trail(uuid, text, text, integer, text) from public;
grant execute on function public.set_trail(uuid, text, text, integer, text) to anon, authenticated;

-- duel_accept: igual que antes, y además devuelve la estela del creador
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
  return json_build_object('ok', true, 'id', d.id, 'seed', d.seed, 'bet', d.bet, 'name', d.a_name, 'avatar', d.a_avatar, 'car', d.a_car, 'time', d.a_time, 'ghost', d.a_ghost, 'trail', d.a_trail);
end $$;
