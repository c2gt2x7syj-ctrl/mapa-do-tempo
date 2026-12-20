-- Mapa do Tempo · alarmes no minuto certo
-- Avisos com "em" (instante exato) saem quando chega a hora; os resumos do dia (sem "em") saem a partir das 8h de Brasília.
-- O pg_cron do próprio Supabase chama /api/avisos a cada 5 minutos (a Vercel no plano grátis só roda 1 vez por dia).

create or replace function public.mapa_push_lote2(p_segredo text, p_agora timestamptz)
returns table (endpoint text, p256dh text, auth text, chave text, titulo text, corpo text, url text)
language plpgsql security definer set search_path = public, extensions as $$
declare v_local timestamp := p_agora at time zone 'America/Sao_Paulo';
begin
  if not public.mapa_push_segredo_ok(p_segredo) then raise exception 'segredo'; end if;
  delete from public.mapa_push_enviados e where e.enviado < now() - interval '60 days';
  delete from public.mapa_push m where m.atualizado < now() - interval '120 days';
  return query
  with devidos as (
    select m.endpoint, m.p256dh, m.auth,
           left(a->>'chave', 80) as chave, left(a->>'titulo', 120) as titulo,
           left(coalesce(a->>'corpo', ''), 300) as corpo, left(coalesce(a->>'url', '/'), 120) as url
    from public.mapa_push m, jsonb_array_elements(m.avisos) a
    where coalesce(a->>'chave', '') <> ''
      and (
        (a ? 'em' and (a->>'em')::timestamptz <= p_agora and (a->>'em')::timestamptz > p_agora - interval '20 minutes')
        or (not a ? 'em' and a->>'dia' = to_char(v_local, 'YYYY-MM-DD') and extract(hour from v_local) >= 8)
      )
  ), novos as (
    insert into public.mapa_push_enviados (endpoint, chave)
    select d.endpoint, d.chave from devidos d
    on conflict do nothing
    returning mapa_push_enviados.endpoint, mapa_push_enviados.chave
  )
  select d.endpoint, d.p256dh, d.auth, d.chave, d.titulo, d.corpo, d.url
  from devidos d join novos n on n.endpoint = d.endpoint and n.chave = d.chave
  limit 5000;
end $$;
grant execute on function public.mapa_push_lote2(text, timestamptz) to anon, authenticated;

-- relógio: a cada 5 minutos
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule(jobid) from cron.job where jobname = 'mapa-avisos';
select cron.schedule('mapa-avisos', '*/5 * * * *', $$ select net.http_get('https://mapa.ocupretar.com.br/api/avisos') $$);
