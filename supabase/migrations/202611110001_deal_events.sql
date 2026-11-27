-- Deals vertical slice: append-only activity log.
-- Run in the staging project first, then production after verification.

create table if not exists public.deal_events (
  id uuid primary key default gen_random_uuid(),
  -- Deliberately no foreign key: the audit trail must survive deal deletion.
  rfq_reference varchar(64) not null,
  type varchar(48) not null,
  actor varchar(128) not null,
  summary text not null check (char_length(summary) between 1 and 500),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Duplicate detection precondition:
-- Before making schema modifications or creating unique indexes, verify that no duplicate
-- deal.erasure_logged audit records exist for any rfq_reference.
-- DO NOT silently delete or discard duplicate audit rows, as doing so destroys immutable audit history.
-- If duplicates exist, fail fast with a descriptive error listing the affected RFQ references
-- so an operator can perform an investigation and manual reconciliation.
do $$
declare
  dup_count integer;
  dup_refs text;
begin
  select count(*), string_agg(rfq_reference, ', ')
  into dup_count, dup_refs
  from (
    select rfq_reference
    from public.deal_events
    where type = 'deal.erasure_logged'
    group by rfq_reference
    having count(*) > 1
  ) sub;

  if dup_count > 0 then
    raise exception 'MIGRATION_PRECONDITION_FAILED: Found % RFQ(s) with duplicate deal.erasure_logged audit rows: [%]. Creating unique index uq_deal_events_erasure_audit_per_rfq requires human reconciliation. Do not silently delete audit records. Investigate timestamps, actors, and metadata, consolidate attribution if appropriate, and re-run migration.', dup_count, dup_refs;
  end if;
end $$;

-- Safe, idempotent column length upgrade for existing tables:
alter table if exists public.deal_events
  alter column rfq_reference type varchar(64);

-- Deterministic catalog-based check constraint discovery and replacement for the 'type' column:
-- 1. Validates that no invalid historical event types exist before modifying constraints.
-- 2. Discovers all check constraints that reference the 'type' column via pg_constraint and pg_attribute.
-- 3. Drops only constraints constraining 'type' (unrelated constraints such as summary length are untouched).
-- 4. Re-adds the unified deal_events_type_check permitting all 8 approved event types including 'deal.erasure_logged'.
do $$
declare
  invalid_count integer;
  invalid_types text;
  con_rec record;
begin
  -- Validate historical data
  select count(*), string_agg(distinct type, ', ')
  into invalid_count, invalid_types
  from public.deal_events
  where type not in (
    'deal.created',
    'deal.qualified',
    'deal.status_changed',
    'deal.note_added',
    'deal.partner_assigned',
    'deal.value_updated',
    'deal.deleted',
    'deal.erasure_logged'
  );

  if invalid_count > 0 then
    raise exception 'MIGRATION_PRECONDITION_FAILED: Found % row(s) with invalid type values: [%]. Please reconcile historical event types before applying constraint.', invalid_count, invalid_types;
  end if;

  -- Deterministically drop all existing check constraints targeting strictly 'type'
  for con_rec in
    select c.conname
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
    where c.conrelid = 'public.deal_events'::regclass
      and c.contype = 'c'
      and a.attname = 'type'
      and array_length(c.conkey, 1) = 1
  loop
    execute format('alter table public.deal_events drop constraint if exists %I', con_rec.conname);
  end loop;

  -- Add complete, verified check constraint
  alter table public.deal_events
    add constraint deal_events_type_check check (
      type in (
        'deal.created',
        'deal.qualified',
        'deal.status_changed',
        'deal.note_added',
        'deal.partner_assigned',
        'deal.value_updated',
        'deal.deleted',
        'deal.erasure_logged'
      )
    );
end $$;

create index if not exists idx_deal_events_created_at on public.deal_events (created_at desc);
create index if not exists idx_deal_events_rfq on public.deal_events (rfq_reference, created_at desc);

-- Partial unique index for idempotent, race-free erasure audit records per RFQ
create unique index if not exists uq_deal_events_erasure_audit_per_rfq
  on public.deal_events (rfq_reference)
  where (type = 'deal.erasure_logged');

alter table public.deal_events enable row level security;

-- The application writes and reads this table exclusively with the service role.
-- No anon/authenticated policies are granted, so the feed is never public.
drop policy if exists "Service role full access on deal_events" on public.deal_events;
create policy "Service role full access on deal_events"
  on public.deal_events
  for all
  to service_role
  using (true)
  with check (true);

-- Defence in depth: rely on RLS, and remove the default PostgREST grants that Supabase
-- applies to new public tables for the anon and authenticated roles.
revoke all on public.deal_events from anon, authenticated;

-- The application accesses this table exclusively through the service role.
-- SELECT and INSERT are granted for activity logging and feed reads;
-- UPDATE is granted strictly for Option A personal-data erasure (redaction).
-- DELETE and TRUNCATE are explicitly revoked across all roles to maintain the append-only audit trail.
grant select, insert, update on public.deal_events to service_role;
revoke delete, truncate on public.deal_events from public, anon, authenticated, service_role;

-- Apply RLS even to the table owner. service_role has BYPASSRLS and is unaffected;
-- verify that behaviour on staging before production.
alter table public.deal_events force row level security;

-- Immutability enforcement: deal.erasure_logged audit rows cannot be updated or deleted even by service_role
create or replace function public.protect_erasure_audit_events()
returns trigger as $$
begin
  if (TG_OP = 'UPDATE' and (OLD.type = 'deal.erasure_logged' or NEW.type = 'deal.erasure_logged')) then
    raise exception 'SECURITY_VIOLATION: deal.erasure_logged audit events are immutable and cannot be updated';
  end if;
  if (TG_OP = 'DELETE' and OLD.type = 'deal.erasure_logged') then
    raise exception 'SECURITY_VIOLATION: deal.erasure_logged audit events cannot be deleted';
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_protect_erasure_audit on public.deal_events;
create trigger trg_protect_erasure_audit
  before update or delete on public.deal_events
  for each row
  execute function public.protect_erasure_audit_events();

-- Statement-level truncate guard: prevent TRUNCATE from wiping the audit log
create or replace function public.prevent_deal_events_truncate()
returns trigger as $$
begin
  raise exception 'SECURITY_VIOLATION: deal_events table cannot be truncated';
end;
$$ language plpgsql;

drop trigger if exists trg_prevent_deal_events_truncate on public.deal_events;
create trigger trg_prevent_deal_events_truncate
  before truncate on public.deal_events
  for each statement
  execute function public.prevent_deal_events_truncate();
