-- Punições (v1). Escada: aviso → advertência (conta por 90 dias) → suspensão de 3 ou 7 dias (só leitura) → banimento.
-- Editor aplica aviso, advertência e suspensão de 3 dias; admin também aplica 7 dias, banimento e desfaz punições.
-- Ninguém pune alguém da equipe nem a conta oficial. Tudo passa pelas funções abaixo (a tabela não aceita insert direto).

create type sanction_reason as enum ('personal_data', 'offense', 'scam', 'spam', 'inappropriate', 'exploit', 'farm', 'other');

alter table sanctions
    add column reason_code sanction_reason not null default 'other',
    add column revoked_at timestamptz,
    add column revoked_by uuid references profiles (id) on delete set null;
alter table sanctions alter column reason set default '';
alter table sanctions add constraint sanctions_reason_length check (char_length(reason) <= 500);

create index sanctions_user_idx on sanctions (user_id, created_at desc);

drop policy "equipe aplica punições" on sanctions;

-- Quem está suspenso ou banido também não publica com o perfil (comentar, curtir, repostar e votar já eram bloqueados).
drop policy "membro publica com perfil" on posts;
create policy "membro publica com perfil" on posts for insert to authenticated
    with check (
        author_id = auth.uid() and not is_anonymous and status = 'new' and not is_leak and not is_pinned
        and not exists (select 1 from profiles where id = auth.uid() and (banned_at is not null or suspended_until > now()))
    );

-- Aplica uma punição e devolve o id. Confere permissões, atualiza a conta, avisa a pessoa e registra no log.
-- Banimento por farm retira as insígnias (revoked_at). Suspensão nova soma ao fim de uma suspensão em andamento.
create function apply_sanction(p_user uuid, p_type sanction_type, p_reason sanction_reason, p_details text, p_days int)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
    actor uuid := auth.uid();
    target profiles;
    details text := coalesce(trim(p_details), '');
    until timestamptz;
    new_id uuid;
begin
    if actor is null or not current_role_is_staff() then
        raise exception 'Só a equipe pode aplicar punições.';
    end if;
    select * into target from profiles where id = p_user;
    if not found then
        raise exception 'Conta não encontrada.';
    end if;
    if target.role <> 'member' or target.is_owner then
        raise exception 'Não dá para punir alguém da equipe. Retire o acesso ao painel antes.';
    end if;
    if target.banned_at is not null then
        raise exception 'Esta conta já está banida.';
    end if;
    if p_reason = 'other' and details = '' then
        raise exception 'Descreva o motivo quando escolher "Outro".';
    end if;
    if char_length(details) > 500 then
        raise exception 'O detalhe do motivo pode ter no máximo 500 caracteres.';
    end if;

    if p_type = 'suspension' then
        if p_days is null or p_days not in (3, 7) then
            raise exception 'A suspensão é de 3 ou 7 dias.';
        end if;
        if p_days = 7 and not current_role_is_admin() then
            raise exception 'Só admin aplica suspensão de 7 dias.';
        end if;
        until := greatest(coalesce(target.suspended_until, now()), now()) + make_interval(days => p_days);
    elsif p_type = 'ban' and not current_role_is_admin() then
        raise exception 'Só admin pode banir.';
    end if;

    insert into sanctions (user_id, type, reason_code, reason, issued_by, expires_at)
    values (
        p_user, p_type, p_reason, details, actor,
        case p_type when 'warning' then now() + interval '90 days' when 'suspension' then until else null end
    )
    returning id into new_id;

    perform set_config('leaks.system', 'on', true);
    if p_type = 'suspension' then
        update profiles set suspended_until = until where id = p_user;
    elsif p_type = 'ban' then
        update profiles set banned_at = now() where id = p_user;
        if p_reason = 'farm' then
            update user_badges set revoked_at = now() where user_id = p_user and revoked_at is null;
        end if;
    end if;
    perform set_config('leaks.system', 'off', true);

    insert into notifications (user_id, kind, payload)
    values (p_user, 'sanction', jsonb_build_object('sanction_id', new_id, 'type', p_type, 'reason', p_reason, 'details', details, 'until', until));

    insert into moderation_log (actor_id, action, target_type, target_id, target_label)
    values (
        actor,
        case p_type when 'notice' then 'noticed' when 'warning' then 'warned' when 'suspension' then 'suspended' else 'banned' end,
        'profile', p_user, '@' || target.nickname
    );
    return new_id;
end;
$$;

-- Desfaz uma punição (só admin): devolve o acesso se era suspensão ou banimento e avisa a pessoa.
-- Insígnias retiradas por farm não voltam sozinhas.
create function revoke_sanction(p_sanction uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
    actor uuid := auth.uid();
    item sanctions;
    target profiles;
begin
    if actor is null or not current_role_is_admin() then
        raise exception 'Só admin pode desfazer punições.';
    end if;
    select * into item from sanctions where id = p_sanction;
    if not found then
        raise exception 'Punição não encontrada.';
    end if;
    if item.revoked_at is not null then
        raise exception 'Esta punição já foi desfeita.';
    end if;
    select * into target from profiles where id = item.user_id;

    update sanctions set revoked_at = now(), revoked_by = actor where id = p_sanction;

    perform set_config('leaks.system', 'on', true);
    if item.type = 'suspension' then
        update profiles set suspended_until = (
            select max(s.expires_at) from sanctions s
            where s.user_id = item.user_id and s.type = 'suspension' and s.revoked_at is null and s.expires_at > now()
        )
        where id = item.user_id;
    elsif item.type = 'ban' then
        update profiles set banned_at = null where id = item.user_id;
    end if;
    perform set_config('leaks.system', 'off', true);

    insert into notifications (user_id, kind, payload)
    values (item.user_id, 'sanction_revoked', jsonb_build_object('sanction_id', item.id, 'type', item.type));

    insert into moderation_log (actor_id, action, target_type, target_id, target_label)
    values (actor, 'sanction_revoked', 'profile', item.user_id, '@' || coalesce(target.nickname, 'conta excluída'));
end;
$$;

revoke all on function apply_sanction(uuid, sanction_type, sanction_reason, text, int) from public, anon;
revoke all on function revoke_sanction(uuid) from public, anon;
grant execute on function apply_sanction(uuid, sanction_type, sanction_reason, text, int) to authenticated;
grant execute on function revoke_sanction(uuid) to authenticated;
