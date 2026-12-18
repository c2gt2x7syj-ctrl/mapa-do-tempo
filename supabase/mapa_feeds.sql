-- Mapa do Tempo · link de agenda (.ics) por conta
-- O app pede um link com a sessão da pessoa; o servidor (/api/agenda) lê os dados com o segredo dele.
create table if not exists public.mapa_feeds (
  token_hash text primary key,
  email text not null unique,
  criado timestamptz not null default now()
);
alter table public.mapa_feeds enable row level security;
revoke all on public.mapa_feeds from anon, authenticated;

-- cria (ou troca) o link da conta; devolve o token só nesta hora
create or replace function public.mapa_feed_criar(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_email text; v_feed text;
begin
  v_email := public.mapa_email_da_sessao(p_token);
  if v_email is null then return json_build_object('ok', false, 'erro', 'sessao'); end if;
  v_feed := translate(encode(gen_random_bytes(32), 'base64'), '+/=', '-_');
  delete from public.mapa_feeds where email = v_email;
  insert into public.mapa_feeds (token_hash, email) values (encode(digest(v_feed, 'sha256'), 'hex'), v_email);
  return json_build_object('ok', true, 'token', v_feed);
end $$;

-- desliga o link da conta
create or replace function public.mapa_feed_desligar(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_email text;
begin
  v_email := public.mapa_email_da_sessao(p_token);
  if v_email is null then return json_build_object('ok', false, 'erro', 'sessao'); end if;
  delete from public.mapa_feeds where email = v_email;
  return json_build_object('ok', true);
end $$;

-- servidor: dados da conta dona do link
create or replace function public.mapa_feed_dados(p_segredo text, p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare v_email text;
begin
  if not public.mapa_push_segredo_ok(p_segredo) then raise exception 'segredo'; end if;
  select email into v_email from public.mapa_feeds where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  if v_email is null then return null; end if;
  return (select dados from public.mapa_dados where email = v_email);
end $$;

grant execute on function public.mapa_feed_criar(text), public.mapa_feed_desligar(text), public.mapa_feed_dados(text, text) to anon, authenticated;
