-- Mapa do Tempo · avisos (Web Push)
-- Cada aparelho guarda aqui a sua inscrição de push e a agenda dos próximos avisos
-- (montada no próprio app). Uma função na Vercel roda todo dia de manhã, pega os avisos
-- do dia e envia. Nenhuma tabela é acessível direto: só pelas funções abaixo.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.mapa_push (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  avisos jsonb not null default '[]'::jsonb,
  atualizado timestamptz not null default now()
);

create table if not exists public.mapa_push_enviados (
  endpoint text not null,
  chave text not null,
  enviado timestamptz not null default now(),
  primary key (endpoint, chave)
);

-- guarda só o hash do segredo do servidor (o segredo fica na Vercel)
create table if not exists public.mapa_push_config (
  id int primary key default 1 check (id = 1),
  segredo_hash text not null
);
insert into public.mapa_push_config (id, segredo_hash)
values (1, 'eed513e3689db9072640041610f0ad90589031985abdb4b49859c2d06ecb91c5')
on conflict (id) do update set segredo_hash = excluded.segredo_hash;

alter table public.mapa_push enable row level security;
alter table public.mapa_push_enviados enable row level security;
alter table public.mapa_push_config enable row level security;
revoke all on public.mapa_push, public.mapa_push_enviados, public.mapa_push_config from anon, authenticated;

-- só serviços de push conhecidos (o servidor nunca faz POST pra um endereço qualquer)
create or replace function public.mapa_push_endpoint_ok(p text)
returns boolean language sql immutable as $$
  select p ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/' and length(p) <= 800
$$;

create or replace function public.mapa_push_segredo_ok(p_segredo text)
returns boolean language sql security definer set search_path = public, extensions as $$
  select exists (select 1 from public.mapa_push_config where segredo_hash = encode(digest(coalesce(p_segredo, ''), 'sha256'), 'hex'))
$$;
revoke all on function public.mapa_push_segredo_ok(text) from public, anon, authenticated;

-- aparelho: liga ou atualiza a agenda de avisos
create or replace function public.mapa_push_salvar(p_endpoint text, p_p256dh text, p_auth text, p_avisos jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_auth text;
begin
  if not public.mapa_push_endpoint_ok(p_endpoint) then return json_build_object('ok', false, 'erro', 'endpoint'); end if;
  if length(coalesce(p_p256dh, '')) not between 80 and 100 or length(coalesce(p_auth, '')) not between 16 and 40 then
    return json_build_object('ok', false, 'erro', 'chaves');
  end if;
  if jsonb_typeof(p_avisos) <> 'array' or jsonb_array_length(p_avisos) > 120 or length(p_avisos::text) > 40000 then
    return json_build_object('ok', false, 'erro', 'avisos');
  end if;
  select auth into v_auth from public.mapa_push where endpoint = p_endpoint;
  if v_auth is not null and v_auth <> p_auth then return json_build_object('ok', false, 'erro', 'auth'); end if;
  if v_auth is null and (select count(*) from public.mapa_push) > 50000 then return json_build_object('ok', false, 'erro', 'cheio'); end if;
  insert into public.mapa_push (endpoint, p256dh, auth, avisos, atualizado)
  values (p_endpoint, p_p256dh, p_auth, p_avisos, now())
  on conflict (endpoint) do update set p256dh = excluded.p256dh, avisos = excluded.avisos, atualizado = now();
  return json_build_object('ok', true);
end $$;

-- aparelho: desliga
create or replace function public.mapa_push_desligar(p_endpoint text, p_auth text)
returns json language sql security definer set search_path = public, extensions as $$
  with x as (delete from public.mapa_push where endpoint = p_endpoint and auth = p_auth returning 1)
  select json_build_object('ok', true)
$$;

-- servidor: avisos de hoje ainda não enviados (já marca como enviados)
create or replace function public.mapa_push_lote(p_segredo text, p_hoje date)
returns table (endpoint text, p256dh text, auth text, chave text, titulo text, corpo text, url text)
language plpgsql security definer set search_path = public, extensions as $$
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
    where a->>'dia' = to_char(p_hoje, 'YYYY-MM-DD') and coalesce(a->>'chave', '') <> ''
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

-- servidor: inscrição que expirou (o serviço de push respondeu 404/410)
create or replace function public.mapa_push_apagar(p_segredo text, p_endpoint text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.mapa_push_segredo_ok(p_segredo) then raise exception 'segredo'; end if;
  delete from public.mapa_push where endpoint = p_endpoint;
end $$;

-- servidor: dados de uma inscrição para o aviso de teste (precisa do auth do próprio aparelho)
create or replace function public.mapa_push_teste(p_segredo text, p_endpoint text, p_auth text)
returns table (endpoint text, p256dh text, auth text)
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.mapa_push_segredo_ok(p_segredo) then raise exception 'segredo'; end if;
  return query select m.endpoint, m.p256dh, m.auth from public.mapa_push m where m.endpoint = p_endpoint and m.auth = p_auth;
end $$;

grant execute on function
  public.mapa_push_salvar(text, text, text, jsonb),
  public.mapa_push_desligar(text, text),
  public.mapa_push_lote(text, date),
  public.mapa_push_apagar(text, text),
  public.mapa_push_teste(text, text, text)
to anon, authenticated;
