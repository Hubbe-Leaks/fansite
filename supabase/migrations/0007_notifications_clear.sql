create policy "dono apaga avisos lidos" on notifications for delete
    using (user_id = auth.uid() and read_at is not null);

grant delete on notifications to authenticated;
