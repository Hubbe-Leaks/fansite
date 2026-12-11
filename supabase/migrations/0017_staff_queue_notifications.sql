-- Avisa a equipe (editores e admins) quando chega publicação nova na fila. Um aviso não lido por pessoa
-- vai acumulando a contagem ("5 publicações novas na fila") em vez de lotar o sino; quem enviou não é revelado.
create function notify_staff_new_submission() returns trigger
language plpgsql security definer set search_path = public as $$
declare
    staff record;
begin
    if new.status <> 'new' then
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

create trigger posts_notify_staff after insert on posts for each row execute function notify_staff_new_submission();
