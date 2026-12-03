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
