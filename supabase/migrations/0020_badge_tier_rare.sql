-- Nível "rara" para insígnias de conquista limitada (ex.: Fundador). Fica em migração própria porque um valor novo de
-- enum só pode ser usado depois que a transação que o criou termina.
alter type badge_tier add value if not exists 'rare';
