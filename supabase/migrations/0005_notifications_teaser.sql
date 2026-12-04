-- =====================================================================
-- Leaks — avisos para a pessoa e imagens desfocadas dos posts LEAK em contagem regressiva.
-- Tudo gratuito: o desfoque é feito pelo nosso servidor (sharp), não pela transformação paga do Supabase.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Avisos: a pessoa só pode marcar como lido (read_at), nunca mudar o texto ou o tipo do aviso.
-- ---------------------------------------------------------------------
drop policy "dono marca como lida" on notifications;
create policy "dono marca como lida" on notifications for update
    using (user_id = auth.uid())
    with check (user_id = auth.uid());
revoke insert, update, delete on notifications from anon, authenticated;
grant update (read_at) on notifications to authenticated;

create index notifications_user_unread on notifications (user_id, created_at desc) where read_at is null;

-- ---------------------------------------------------------------------
-- Imagens de LEAK em teaser: cada imagem tem uma versão desfocada (blur_path).
-- Enquanto o teaser não termina, só a versão desfocada é entregue; o original fica inacessível.
-- ---------------------------------------------------------------------
alter table post_images add column blur_path text;

-- Imagens públicas já com o caminho certo para o momento (desfocado no teaser, original depois).
create view public_post_images with (security_barrier = true) as
select
    pi.post_id,
    pi.position,
    pi.width,
    pi.height,
    pi.alt,
    case when pp.teaser_until is not null and pp.teaser_until > now() then pi.blur_path else pi.storage_path end as path,
    (pp.teaser_until is not null and pp.teaser_until > now()) as is_teaser
from post_images pi
join public_posts pp on pp.id = pi.post_id
where pp.teaser_until is null or pp.teaser_until <= now() or pi.blur_path is not null;

grant select on public_post_images to anon, authenticated;

-- Storage: original só depois da revelação; a versão desfocada pode sair durante o teaser.
drop policy "imagens de posts públicos" on storage.objects;
create policy "imagens de posts públicos" on storage.objects for select
    using (
        bucket_id = 'post-images'
        and (
            exists (
                select 1 from public.public_post_images ppi
                where ppi.path = storage.objects.name
            )
            or public.current_role_is_staff()
        )
    );
