-- =====================================================================
-- Leaks — "Limpar lidas" no painel de notificações.
-- Cada pessoa pode apagar só os PRÓPRIOS avisos que JÁ LEU (os não lidos ficam até serem vistos).
-- =====================================================================

create policy "dono apaga avisos lidos" on notifications for delete
    using (user_id = auth.uid() and read_at is not null);

grant delete on notifications to authenticated;
