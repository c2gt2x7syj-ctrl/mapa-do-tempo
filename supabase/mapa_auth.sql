-- Mapa do Tempo: dados por conta Ocupretar (mesmas contas do Adesivos, tabela public.ocupretar_users).
-- Só cria objetos novos com prefixo mapa_. Não altera nada do Adesivos.
-- Acesso só pelas funções abaixo (SECURITY DEFINER); as tabelas ficam com RLS ligado e sem políticas.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.mapa_dados (
  email text primary key,
  dados jsonb not null,
  atualizado timestamptz not null default now()
);

create table if not exists public.mapa_sessoes (
  token_hash text primary key,
  email text not null,
  criado timestamptz not null default now(),
  expira timestamptz not null default now() + interval '60 days'
);
create index if not exists mapa_sessoes_email on public.mapa_sessoes (email);

create table if not exists public.mapa_tentativas (
  email text not null,
  quando timestamptz not null default now()
);
create index if not exists mapa_tentativas_email on public.mapa_tentativas (email, quando);

alter table public.mapa_dados enable row level security;
alter table public.mapa_sessoes enable row level security;
alter table public.mapa_tentativas enable row level security;
revoke all on public.mapa_dados, public.mapa_sessoes, public.mapa_tentativas from anon, authenticated;

-- e-mail da sessão válida (ou null)
create or replace function public.mapa_email_da_sessao(p_token text)
returns text language sql security definer set search_path = public, extensions as $$
  select email from public.mapa_sessoes
  where token_hash = encode(digest(p_token, 'sha256'), 'hex') and expira > now()
$$;
revoke all on function public.mapa_email_da_sessao(text) from public, anon, authenticated;

-- entrar: confere a senha da conta Ocupretar e devolve um token de sessão
create or replace function public.mapa_entrar(p_email text, p_senha text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare
  v_email text := lower(trim(p_email));
  v_hash text;
  v_nome text;
  v_token text;
  v_falhas int;
begin
  select count(*) into v_falhas from public.mapa_tentativas
    where email = v_email and quando > now() - interval '15 minutes';
  if v_falhas >= 8 then
    return json_build_object('ok', false, 'erro', 'muitas_tentativas');
  end if;

  select password_hash, coalesce(nullif(name, ''), username) into v_hash, v_nome
    from public.ocupretar_users where lower(email) = v_email limit 1;

  if v_hash is null then
    insert into public.mapa_tentativas (email) values (v_email);
    perform pg_sleep(0.4);
    return json_build_object('ok', false, 'erro', case when v_nome is null then 'credenciais' else 'sem_senha' end);
  end if;

  -- bcrypt $2b$ e $2a$ são compatíveis na verificação
  if crypt(p_senha, replace(v_hash, '$2b$', '$2a$')) <> replace(v_hash, '$2b$', '$2a$') then
    insert into public.mapa_tentativas (email) values (v_email);
    perform pg_sleep(0.4);
    return json_build_object('ok', false, 'erro', 'credenciais');
  end if;

  delete from public.mapa_tentativas where email = v_email;
  delete from public.mapa_sessoes where expira < now();
  v_token := encode(gen_random_bytes(32), 'hex');
  insert into public.mapa_sessoes (token_hash, email) values (encode(digest(v_token, 'sha256'), 'hex'), v_email);
  return json_build_object('ok', true, 'token', v_token, 'nome', v_nome, 'email', v_email);
end $$;

create or replace function public.mapa_carregar(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_email text := public.mapa_email_da_sessao(p_token); v_row public.mapa_dados;
begin
  if v_email is null then return json_build_object('ok', false, 'erro', 'sessao'); end if;
  select * into v_row from public.mapa_dados where email = v_email;
  return json_build_object('ok', true, 'dados', v_row.dados, 'atualizado', v_row.atualizado);
end $$;

create or replace function public.mapa_salvar(p_token text, p_dados jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_email text := public.mapa_email_da_sessao(p_token);
begin
  if v_email is null then return json_build_object('ok', false, 'erro', 'sessao'); end if;
  if pg_column_size(p_dados) > 2000000 then return json_build_object('ok', false, 'erro', 'grande_demais'); end if;
  insert into public.mapa_dados (email, dados, atualizado) values (v_email, p_dados, now())
    on conflict (email) do update set dados = excluded.dados, atualizado = now();
  return json_build_object('ok', true);
end $$;

create or replace function public.mapa_sair(p_token text)
returns json language sql security definer set search_path = public, extensions as $$
  delete from public.mapa_sessoes where token_hash = encode(digest(p_token, 'sha256'), 'hex');
  select json_build_object('ok', true);
$$;

grant execute on function public.mapa_entrar(text, text), public.mapa_carregar(text), public.mapa_salvar(text, jsonb), public.mapa_sair(text) to anon, authenticated;
