insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
    ('profile-media', 'profile-media', true, 2 * 1024 * 1024, array['image/webp']),
    ('post-images', 'post-images', false, 3 * 1024 * 1024, array['image/webp'])
on conflict (id) do update
    set public = excluded.public,
        file_size_limit = excluded.file_size_limit,
        allowed_mime_types = excluded.allowed_mime_types;

create policy "imagens de posts públicos" on storage.objects for select
    using (
        bucket_id = 'post-images'
        and (
            exists (
                select 1
                from public.post_images pi
                join public.public_posts pp on pp.id = pi.post_id
                where pi.storage_path = storage.objects.name and pp.body is not null
            )
            or public.current_role_is_staff()
        )
    );

create policy "autor registra imagens do próprio post novo" on public.post_images for insert to authenticated
    with check (
        storage_path like post_id::text || '/%'
        and exists (
            select 1 from public.posts p
            where p.id = post_id and p.author_id = auth.uid() and p.status = 'new' and not p.is_anonymous
        )
    );

create policy "autor vê imagens do próprio post" on public.post_images for select
    using (exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid()));
