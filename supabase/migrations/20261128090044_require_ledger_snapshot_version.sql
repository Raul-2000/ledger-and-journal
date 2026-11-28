alter table public.ledger_contents add constraint ledger_snapshot_version_required check (content ? 'version' and content->'version' = '2'::jsonb);
