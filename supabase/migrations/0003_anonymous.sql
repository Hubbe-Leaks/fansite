-- =====================================================================
-- Leaks — publicação anônima e rastreio pelo código.
-- Só a rota /api/anonymous-posts (service role) usa isto. Nada aqui guarda IP, conta ou cookie.
-- =====================================================================

-- Conta um envio do dispositivo no dia e diz se ainda está dentro do limite.
-- O "dispositivo" é um HMAC (token aleatório do navegador + segredo + dia): não dá para ligar a ninguém,
-- muda todo dia e não é gravado junto da publicação. A linha é apagada no dia seguinte (cron).
create function bump_anonymous_limit(p_device_hash text, p_limit int) returns boolean
language plpgsql security definer set search_path = public as $$
declare
    total int;
begin
    insert into anonymous_rate_limits (device_hash, day, count)
    values (p_device_hash, current_date, 1)
    on conflict (device_hash, day) do update set count = anonymous_rate_limits.count + 1
    returning count into total;
    return total <= p_limit;
end;
$$;

-- Só o servidor (service role) chama: visitantes e contas logadas não.
revoke all on function bump_anonymous_limit(text, int) from public, anon, authenticated;
grant execute on function bump_anonymous_limit(text, int) to service_role;

-- O hash do código de acompanhamento nunca é lido por anon/authenticated (a RLS de posts já bloqueia;
-- isto é uma segunda trava caso alguma política futura libere a tabela). Em Postgres, tirar uma coluna
-- exige trocar o SELECT da tabela inteira por SELECT coluna a coluna.
revoke select on posts from anon, authenticated;
grant select (
    id, slug, title, body, category, is_anonymous, author_id, reply_to_id, status, rejection_reason,
    is_leak, is_pinned, scheduled_at, teaser_until, submitted_at, approved_at, search
) on posts to anon, authenticated;
