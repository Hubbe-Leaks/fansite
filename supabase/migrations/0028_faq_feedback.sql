create table faq_feedback (
    faq_id text not null check (faq_id ~ '^[a-z0-9-]{1,80}$'),
    voter_key text not null check (voter_key ~ '^[0-9a-f]{64}$'),
    helpful boolean not null,
    updated_at timestamptz not null default now(),
    primary key (faq_id, voter_key)
);

alter table faq_feedback enable row level security;
revoke all on faq_feedback from anon, authenticated;
