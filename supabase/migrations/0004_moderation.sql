-- =====================================================================
-- Leaks — painel da equipe (moderação, denúncias, posts LEAK).
--
-- Cada ação é uma função que: (1) confere que quem chama é da equipe, (2) faz a mudança,
-- (3) grava no registro de ações e (4) avisa o autor — tudo na mesma transação.
-- Assim não existe decisão sem registro, e o painel não precisa da service role.
-- Publicações anônimas: o rótulo do registro é sempre "Anônimo"; não existe autor para registrar nem avisar.
-- =====================================================================

-- Rótulo de uma publicação para o registro: nunca revela quem enviou uma anônima.
create function moderation_label(p_post posts) returns text
language sql stable security definer set search_path = public as $$
    select case
        when p_post.is_anonymous then 'Anônimo'
        else coalesce('@' || (select nickname from profiles where id = p_post.author_id), 'Conta excluída')
    end || ': ' || left(coalesce(p_post.title, p_post.body), 60);
$$;

-- Aprovar (com ou sem ajuste de digitação) ou reprovar uma publicação da fila.
create function moderate_post(
    p_post uuid,
    p_decision text,
    p_reason rejection_reason default null,
    p_body text default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
    target posts;
    edited boolean := false;
    action_name text;
begin
    if not current_role_is_staff() then
        raise exception 'Apenas a equipe pode moderar publicações';
    end if;
    select * into target from posts where id = p_post for update;
    if not found or target.status not in ('new', 'in_review') then
        raise exception 'Esta publicação não está mais na fila';
    end if;

    if p_decision = 'approve' then
        if p_body is not null and btrim(p_body) <> '' and p_body <> target.body then
            if char_length(p_body) > 2000 then
                raise exception 'O texto passou de 2.000 caracteres';
            end if;
            update posts set body = p_body where id = p_post;
            edited := true;
        end if;
        -- O guard_post_update preenche approved_at.
        update posts set status = 'approved', rejection_reason = null where id = p_post;
        action_name := case when edited then 'approved_with_edits' else 'approved' end;
    elsif p_decision = 'reject' then
        if p_reason is null then
            raise exception 'Escolha o motivo da reprovação';
        end if;
        update posts set status = 'rejected', rejection_reason = p_reason where id = p_post;
        action_name := 'rejected';
    else
        raise exception 'Decisão inválida';
    end if;

    select * into target from posts where id = p_post;
    insert into moderation_log (actor_id, action, target_type, target_id, target_label)
    values (auth.uid(), action_name, 'post', p_post, moderation_label(target));

    -- Aviso só para publicações com perfil (anônimas não têm dono; o status sai no /track).
    if not target.is_anonymous and target.author_id is not null then
        insert into notifications (user_id, kind, payload)
        values (
            target.author_id,
            case when p_decision = 'approve' then 'post_approved' else 'post_rejected' end,
            jsonb_build_object('post_id', p_post, 'slug', target.slug, 'reason', target.rejection_reason)
        );
    end if;
end;
$$;

-- "Desfazer" do painel: devolve à fila uma decisão tomada há pouco (até 10 minutos), pela mesma pessoa.
create function undo_moderation(p_post uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
    target posts;
begin
    if not current_role_is_staff() then
        raise exception 'Apenas a equipe pode moderar publicações';
    end if;
    if not exists (
        select 1 from moderation_log
        where target_id = p_post and actor_id = auth.uid()
          and action in ('approved', 'approved_with_edits', 'rejected')
          and created_at > now() - interval '10 minutes'
    ) then
        raise exception 'Só dá para desfazer uma decisão sua dos últimos 10 minutos';
    end if;
    update posts set status = 'in_review', rejection_reason = null, approved_at = null where id = p_post;
    select * into target from posts where id = p_post;
    delete from notifications
    where payload ->> 'post_id' = p_post::text and kind in ('post_approved', 'post_rejected')
      and created_at > now() - interval '10 minutes';
    insert into moderation_log (actor_id, action, target_type, target_id, target_label)
    values (auth.uid(), 'reopened', 'post', p_post, moderation_label(target));
end;
$$;

-- Resolver as denúncias de um comentário: remover de vez ou restaurar.
create function resolve_comment_reports(p_comment uuid, p_remove boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
    target comments;
    label text;
begin
    if not current_role_is_staff() then
        raise exception 'Apenas a equipe pode resolver denúncias';
    end if;
    select * into target from comments where id = p_comment for update;
    if not found then
        raise exception 'Comentário não encontrado';
    end if;
    update comment_reports set resolved_at = now() where comment_id = p_comment and resolved_at is null;
    if p_remove then
        update comments set removed_at = now(), is_hidden = true where id = p_comment;
    else
        update comments set is_hidden = false where id = p_comment;
    end if;
    label := coalesce('@' || (select nickname from profiles where id = target.author_id), 'Conta excluída')
        || ': ' || left(target.body, 60);
    insert into moderation_log (actor_id, action, target_type, target_id, target_label)
    values (auth.uid(), case when p_remove then 'deleted' else 'restored' end, 'comment', p_comment, label);
end;
$$;

-- Post LEAK: publicado pelo perfil oficial "Leaks", já aprovado, com agendamento, teaser e data no calendário opcionais.
create function create_leak_post(
    p_slug text,
    p_title text,
    p_body text,
    p_category post_category,
    p_publish_at timestamptz default null,
    p_teaser_until timestamptz default null,
    p_calendar_date date default null,
    p_calendar_type calendar_type default null,
    p_calendar_title text default null
) returns text
language plpgsql security definer set search_path = public as $$
declare
    official uuid;
    new_post posts;
begin
    if not current_role_is_staff() then
        raise exception 'Apenas a equipe pode publicar posts LEAK';
    end if;
    if p_publish_at is not null and p_publish_at < now() - interval '1 minute' then
        raise exception 'A data de publicação precisa ser no futuro';
    end if;
    if p_teaser_until is not null and p_teaser_until <= coalesce(p_publish_at, now()) then
        raise exception 'A revelação precisa ser depois da publicação';
    end if;
    select id into official from profiles where lower(nickname) = 'leaks' and role = 'admin';
    if official is null then
        raise exception 'Perfil oficial Leaks não encontrado';
    end if;

    insert into posts (slug, title, body, category, is_anonymous, author_id, status, is_leak,
                       scheduled_at, teaser_until, approved_at)
    values (p_slug, p_title, p_body, p_category, false, official, 'approved', true,
            p_publish_at, p_teaser_until, now())
    returning * into new_post;

    if p_calendar_date is not null and p_calendar_type is not null then
        insert into calendar_dates (post_id, date, type, title)
        values (new_post.id, p_calendar_date, p_calendar_type, coalesce(nullif(btrim(p_calendar_title), ''), coalesce(p_title, left(p_body, 60))));
    end if;

    insert into moderation_log (actor_id, action, target_type, target_id, target_label)
    values (auth.uid(), case when p_publish_at is not null then 'scheduled' else 'approved' end, 'post', new_post.id,
            moderation_label(new_post));
    return new_post.slug;
end;
$$;

-- Só contas logadas podem chamar (e cada função recusa quem não é da equipe).
revoke all on function moderation_label(posts) from public, anon, authenticated;
revoke all on function moderate_post(uuid, text, rejection_reason, text) from public, anon;
revoke all on function undo_moderation(uuid) from public, anon;
revoke all on function resolve_comment_reports(uuid, boolean) from public, anon;
revoke all on function create_leak_post(text, text, text, post_category, timestamptz, timestamptz, date, calendar_type, text) from public, anon;
grant execute on function moderate_post(uuid, text, rejection_reason, text) to authenticated;
grant execute on function undo_moderation(uuid) to authenticated;
grant execute on function resolve_comment_reports(uuid, boolean) to authenticated;
grant execute on function create_leak_post(text, text, text, post_category, timestamptz, timestamptz, date, calendar_type, text) to authenticated;

-- ---------------------------------------------------------------------
-- Correção de segurança: no Postgres, toda função nasce executável por PUBLIC, e o Supabase expõe as
-- funções do schema public na API. Estas são internas (rodam como dono e ignoram a RLS) e NÃO podem ser
-- chamadas por visitantes nem contas comuns — senão alguém se daria insígnias ou recompensas.
-- Elas continuam funcionando dentro dos triggers e do pg_cron, que rodam como dono.
-- ---------------------------------------------------------------------
revoke all on function grant_badge(uuid, text) from public, anon, authenticated;
revoke all on function evaluate_progress(uuid) from public, anon, authenticated;
-- Super curtida: só contas logadas (as funções já recusam visitante, isto só fecha a porta antes).
revoke all on function give_super_like(uuid) from public, anon;
revoke all on function super_likes_left() from public, anon;
grant execute on function give_super_like(uuid) to authenticated;
grant execute on function super_likes_left() to authenticated;
