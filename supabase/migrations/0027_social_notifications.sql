create index notifications_user_kind_unread on notifications (user_id, kind) where read_at is null;

-- Diz se a ação de p_actor pode gerar aviso para p_target: nunca para si mesmo, nunca de conta suspensa/banida
-- e nunca para conta banida. p_actor nulo = publicação anônima (o aviso sai sem revelar quem é).
create function can_notify(p_actor uuid, p_target uuid) returns boolean
language sql stable security definer set search_path = public as $$
    select p_target is not null
        and p_target is distinct from p_actor
        and not exists (select 1 from profiles where id = p_actor and (banned_at is not null or suspended_until > now()))
        and exists (select 1 from profiles where id = p_target and banned_at is null);
$$;

-- Avisos agrupados (curtidas e reposts): se já existe um não lido do mesmo alvo, soma 1 e troca quem fez por último;
-- senão cria um novo com contagem 1.
create function bump_notification(p_user uuid, p_kind text, p_key text, p_target uuid, p_actor uuid, p_payload jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
    existing notifications;
begin
    select * into existing from notifications
    where user_id = p_user and kind = p_kind and read_at is null and payload ->> p_key = p_target::text
    order by created_at desc limit 1 for update;
    if found then
        update notifications
        set payload = payload || jsonb_build_object('actor_id', p_actor, 'count', coalesce((payload ->> 'count')::int, 1) + 1),
            created_at = now()
        where id = existing.id;
    else
        insert into notifications (user_id, kind, payload)
        values (p_user, p_kind, p_payload || jsonb_build_object('actor_id', p_actor, 'count', 1));
    end if;
end;
$$;

-- Desfaz uma unidade do aviso agrupado ainda não lido (descurtiu ou desfez o repost): diminui a contagem,
-- troca quem aparece se era a pessoa que desfez e apaga o aviso quando chega a zero. Aviso já lido fica como está.
create function unbump_notification(p_user uuid, p_kind text, p_key text, p_target uuid, p_actor uuid, p_replacement uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
    existing notifications;
    total int;
begin
    select * into existing from notifications
    where user_id = p_user and kind = p_kind and read_at is null and payload ->> p_key = p_target::text
    order by created_at desc limit 1 for update;
    if not found then
        return;
    end if;
    total := coalesce((existing.payload ->> 'count')::int, 1);
    if total <= 1 or p_replacement is null then
        delete from notifications where id = existing.id;
    else
        update notifications
        set payload = payload || jsonb_build_object(
            'count', total - 1,
            'actor_id', case when existing.payload ->> 'actor_id' = p_actor::text then to_jsonb(p_replacement) else existing.payload -> 'actor_id' end
        )
        where id = existing.id;
    end if;
end;
$$;

-- Ids das contas marcadas com @nick no texto (até 5 por texto, sem repetir). Aceita ponto final colado no apelido.
create function mentioned_profiles(p_text text) returns setof uuid
language sql stable security definer set search_path = public as $$
    select distinct pr.id
    from (
        select m[1] as nick
        from regexp_matches(coalesce(p_text, ''), '(?:^|[^A-Za-z0-9._-])@([A-Za-z0-9._-]{3,20})', 'g') as m
        limit 5
    ) found
    join profiles pr on lower(pr.nickname) = lower(found.nick) or lower(pr.nickname) = lower(rtrim(found.nick, '.'));
$$;

-- Curtida em publicação aprovada com perfil avisa o autor (agrupado); descurtir desfaz.
create function notify_post_like() returns trigger
language plpgsql security definer set search_path = public as $$
declare
    target posts;
begin
    if tg_op = 'INSERT' then
        select * into target from posts where id = new.post_id and status = 'approved';
        if found and can_notify(new.user_id, target.author_id) then
            perform bump_notification(target.author_id, 'post_like', 'post_id', target.id, new.user_id,
                jsonb_build_object('post_id', target.id, 'slug', target.slug));
        end if;
        return new;
    end if;
    select * into target from posts where id = old.post_id;
    if found and target.author_id is not null then
        perform unbump_notification(target.author_id, 'post_like', 'post_id', target.id, old.user_id,
            (select user_id from post_likes where post_id = old.post_id and user_id <> target.author_id order by created_at desc limit 1));
    end if;
    return old;
end;
$$;
create trigger post_likes_notify after insert or delete on post_likes for each row execute function notify_post_like();

-- Curtida em comentário visível avisa o autor do comentário (agrupado); descurtir desfaz.
create function notify_comment_like() returns trigger
language plpgsql security definer set search_path = public as $$
declare
    target comments;
    post_slug text;
begin
    if tg_op = 'INSERT' then
        select * into target from comments where id = new.comment_id and not is_hidden and removed_at is null;
        if found and can_notify(new.user_id, target.author_id) then
            select slug into post_slug from posts where id = target.post_id and status = 'approved';
            if post_slug is not null then
                perform bump_notification(target.author_id, 'comment_like', 'comment_id', target.id, new.user_id,
                    jsonb_build_object('comment_id', target.id, 'post_id', target.post_id, 'slug', post_slug, 'excerpt', left(target.body, 100)));
            end if;
        end if;
        return new;
    end if;
    select * into target from comments where id = old.comment_id;
    if found and target.author_id is not null then
        perform unbump_notification(target.author_id, 'comment_like', 'comment_id', target.id, old.user_id,
            (select user_id from comment_likes where comment_id = old.comment_id and user_id <> target.author_id order by created_at desc limit 1));
    end if;
    return old;
end;
$$;
create trigger comment_likes_notify after insert or delete on comment_likes for each row execute function notify_comment_like();

-- Repost de publicação com perfil avisa o autor (agrupado); desfazer o repost desfaz o aviso.
create function notify_repost() returns trigger
language plpgsql security definer set search_path = public as $$
declare
    target posts;
begin
    if tg_op = 'INSERT' then
        select * into target from posts where id = new.post_id and status = 'approved';
        if found and can_notify(new.user_id, target.author_id) then
            perform bump_notification(target.author_id, 'repost', 'post_id', target.id, new.user_id,
                jsonb_build_object('post_id', target.id, 'slug', target.slug));
        end if;
        return new;
    end if;
    select * into target from posts where id = old.post_id;
    if found and target.author_id is not null then
        perform unbump_notification(target.author_id, 'repost', 'post_id', target.id, old.user_id,
            (select user_id from reposts where post_id = old.post_id and user_id <> target.author_id order by created_at desc limit 1));
    end if;
    return old;
end;
$$;
create trigger reposts_notify after insert or delete on reposts for each row execute function notify_repost();

-- Comentário novo avisa: quem foi respondido, o autor da publicação e quem foi marcado com @.
-- Cada pessoa recebe só um aviso por comentário (resposta > comentário no post > marcação).
create function notify_comment() returns trigger
language plpgsql security definer set search_path = public as $$
declare
    target posts;
    parent_author uuid;
    notified uuid[] := array_remove(array[new.author_id], null);
    base jsonb;
    mentioned uuid;
begin
    if new.is_hidden or new.removed_at is not null then
        return new;
    end if;
    select * into target from posts where id = new.post_id and status = 'approved';
    if not found then
        return new;
    end if;
    base := jsonb_build_object('comment_id', new.id, 'post_id', target.id, 'slug', target.slug, 'actor_id', new.author_id,
        'excerpt', left(new.body, 100), 'has_gif', new.gif_url is not null);
    if new.parent_id is not null then
        select author_id into parent_author from comments where id = new.parent_id;
        if can_notify(new.author_id, parent_author) then
            insert into notifications (user_id, kind, payload) values (parent_author, 'comment_reply', base);
            notified := notified || parent_author;
        end if;
    end if;
    if can_notify(new.author_id, target.author_id) and not (target.author_id = any (notified)) then
        insert into notifications (user_id, kind, payload) values (target.author_id, 'post_comment', base);
        notified := notified || target.author_id;
    end if;
    for mentioned in select * from mentioned_profiles(new.body) loop
        if can_notify(new.author_id, mentioned) and not (mentioned = any (notified)) then
            insert into notifications (user_id, kind, payload) values (mentioned, 'mention', base || jsonb_build_object('source', 'comment'));
            notified := notified || mentioned;
        end if;
    end loop;
    return new;
end;
$$;
create trigger comments_notify after insert on comments for each row execute function notify_comment();

-- Comentário removido, escondido ou apagado leva junto os avisos que ele gerou.
create function clear_comment_notifications() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if tg_op = 'DELETE' then
        delete from notifications where payload ->> 'comment_id' = old.id::text;
        return old;
    end if;
    if (new.is_hidden and not old.is_hidden) or (new.removed_at is not null and old.removed_at is null) then
        delete from notifications where payload ->> 'comment_id' = new.id::text;
    end if;
    return new;
end;
$$;
create trigger comments_clear_notifications after update or delete on comments for each row execute function clear_comment_notifications();

-- Publicação que acaba de ser aprovada avisa o autor da publicação citada e quem foi marcado com @.
-- Anônima avisa sem dizer quem é. Leak agendado para o futuro não avisa, para não revelar o conteúdo antes da hora.
create function notify_post_published() returns trigger
language plpgsql security definer set search_path = public as $$
declare
    quoted_author uuid;
    notified uuid[] := array_remove(array[new.author_id], null);
    base jsonb;
    mentioned uuid;
begin
    if new.status <> 'approved' or (tg_op = 'UPDATE' and old.status = 'approved') then
        return new;
    end if;
    if new.scheduled_at > now() or new.teaser_until > now() then
        return new;
    end if;
    base := jsonb_build_object('post_id', new.id, 'slug', new.slug, 'actor_id', new.author_id,
        'excerpt', left(coalesce(new.title || ' ', '') || new.body, 100));
    if new.quote_of_id is not null then
        select author_id into quoted_author from posts where id = new.quote_of_id;
        if can_notify(new.author_id, quoted_author) then
            insert into notifications (user_id, kind, payload) values (quoted_author, 'quote', base);
            notified := notified || quoted_author;
        end if;
    end if;
    for mentioned in select * from mentioned_profiles(coalesce(new.title, '') || ' ' || new.body) loop
        if can_notify(new.author_id, mentioned) and not (mentioned = any (notified)) then
            insert into notifications (user_id, kind, payload) values (mentioned, 'mention', base || jsonb_build_object('source', 'post'));
            notified := notified || mentioned;
        end if;
    end loop;
    return new;
end;
$$;
create trigger posts_notify_published after insert or update of status on posts for each row execute function notify_post_published();

-- Publicação apagada leva junto os avisos sociais que apontam para ela.
create function clear_post_notifications() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    delete from notifications
    where payload ->> 'post_id' = old.id::text
      and kind in ('post_like', 'comment_like', 'repost', 'post_comment', 'comment_reply', 'quote', 'mention');
    return old;
end;
$$;
create trigger posts_clear_notifications after delete on posts for each row execute function clear_post_notifications();

revoke execute on function can_notify(uuid, uuid) from public, anon, authenticated;
revoke execute on function bump_notification(uuid, text, text, uuid, uuid, jsonb) from public, anon, authenticated;
revoke execute on function unbump_notification(uuid, text, text, uuid, uuid, uuid) from public, anon, authenticated;
revoke execute on function mentioned_profiles(text) from public, anon, authenticated;
