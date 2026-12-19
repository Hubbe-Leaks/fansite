-- Ordem dos emblemas no perfil, escolhida pela dona da conta (vazio = ordem padrão por nível).
alter table user_badges add column display_order smallint check (display_order between 1 and 100);

-- Salva a ordem dos emblemas da própria conta: a posição de cada id na lista vira a ordem; os que ficarem fora voltam ao padrão.
create function set_badge_order(p_badges text[]) returns void
language plpgsql security definer set search_path = public as $$
declare
    me uuid := auth.uid();
    position_index int;
begin
    if me is null then
        raise exception 'Entre na sua conta para organizar os emblemas.';
    end if;
    if p_badges is null or coalesce(array_length(p_badges, 1), 0) > 100 then
        raise exception 'Lista de emblemas inválida.';
    end if;

    update user_badges set display_order = null where user_id = me and not (badge_id = any (p_badges));
    for position_index in 1 .. coalesce(array_length(p_badges, 1), 0) loop
        update user_badges set display_order = position_index where user_id = me and badge_id = p_badges[position_index];
    end loop;
end;
$$;
revoke all on function set_badge_order(text[]) from public, anon;
grant execute on function set_badge_order(text[]) to authenticated;
