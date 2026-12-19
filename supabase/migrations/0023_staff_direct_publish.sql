-- Publicação da equipe (editores e admins) feita pelo formulário do feed vai direto ao ar, sem passar pela fila.

-- Publica uma publicação recém-enviada pela própria pessoa da equipe: aprova, registra no log e não avisa ninguém.
create function publish_staff_post(p_post uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
    target posts;
begin
    if not current_role_is_staff() then
        raise exception 'Apenas a equipe publica sem passar pela fila';
    end if;
    select * into target from posts where id = p_post for update;
    if not found or target.author_id is distinct from auth.uid() or target.is_anonymous or target.status <> 'new' then
        raise exception 'Esta publicação não pode ser publicada direto';
    end if;

    update posts set status = 'approved', rejection_reason = null where id = p_post returning * into target;

    insert into moderation_log (actor_id, action, target_type, target_id, target_label)
    values (auth.uid(), 'approved', 'post', p_post, moderation_label(target));
    return target.slug;
end;
$$;
revoke all on function publish_staff_post(uuid) from public, anon;
grant execute on function publish_staff_post(uuid) to authenticated;

-- Avisa a equipe quando chega publicação nova na fila; publicação da própria equipe não entra na fila, então não avisa.
create or replace function notify_staff_new_submission() returns trigger
language plpgsql security definer set search_path = public as $$
declare
    staff record;
begin
    if new.status <> 'new' then
        return new;
    end if;
    if not new.is_anonymous and exists (select 1 from profiles where id = new.author_id and role in ('editor', 'admin')) then
        return new;
    end if;
    for staff in
        select id from profiles
        where role in ('editor', 'admin') and banned_at is null and id is distinct from new.author_id
    loop
        update notifications
        set payload = jsonb_build_object('count', coalesce((payload ->> 'count')::int, 0) + 1),
            created_at = now()
        where user_id = staff.id and kind = 'queue_new' and read_at is null;
        if not found then
            insert into notifications (user_id, kind, payload) values (staff.id, 'queue_new', jsonb_build_object('count', 1));
        end if;
    end loop;
    return new;
end;
$$;
revoke all on function notify_staff_new_submission() from public, anon, authenticated;
