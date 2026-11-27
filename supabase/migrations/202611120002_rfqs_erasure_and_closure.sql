-- Migration Proposal: Add persistent erasure markers, closure timestamps, and legal hold flags to public.rfqs
-- Status: PROPOSAL ONLY — DO NOT EXECUTE LOCALLY OR DIRECTLY.
-- Staging verification required prior to any execution.
-- Prerequisite check: fails fast if public.rfqs is missing.
-- Rollback strategy: ALTER TABLE public.rfqs DROP COLUMN IF EXISTS is_erased, DROP COLUMN IF EXISTS erased_at, DROP COLUMN IF EXISTS erasure_status, DROP COLUMN IF EXISTS erasure_reason, DROP COLUMN IF EXISTS cleanup_claimed_at, DROP COLUMN IF EXISTS cleanup_owner, DROP COLUMN IF EXISTS closed_at, DROP COLUMN IF EXISTS legal_hold;

alter table public.rfqs 
  add column if not exists is_erased boolean not null default false,
  add column if not exists erased_at timestamptz null,
  add column if not exists erasure_status varchar(32) null default null,
  add column if not exists erasure_reason varchar(64) null,
  add column if not exists cleanup_claimed_at timestamptz null,
  add column if not exists cleanup_owner varchar(64) null,
  add column if not exists closed_at timestamptz null,
  add column if not exists legal_hold boolean not null default false;

-- Backfill erasure_status only for rows that are already marked erased but lack an explicit lifecycle state
update public.rfqs
  set erasure_status = 'complete'
  where is_erased is true and erasure_status is null;

-- Ensure lifecycle status adheres to the approved state model
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.rfqs'::regclass
      and conname = 'rfqs_erasure_status_check'
  ) then
    alter table public.rfqs
      add constraint rfqs_erasure_status_check check (
        erasure_status is null or erasure_status in ('pending_cleanup', 'complete', 'failed')
      );
  end if;
end $$;

create index if not exists idx_rfqs_closed_at on public.rfqs (closed_at) where closed_at is not null;
create index if not exists idx_rfqs_legal_hold on public.rfqs (legal_hold) where legal_hold is true;
create index if not exists idx_rfqs_is_erased on public.rfqs (is_erased) where is_erased is true;
create index if not exists idx_rfqs_erasure_status on public.rfqs (erasure_status) where erasure_status = 'pending_cleanup';
create index if not exists idx_rfqs_cleanup_claimed_at on public.rfqs (cleanup_claimed_at) where cleanup_claimed_at is not null;
