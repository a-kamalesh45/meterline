-- Run once after schema.sql. The transaction rolls back on any conflict.
begin;
alter table public.reports
  add column public_id uuid not null default gen_random_uuid() unique,
  add column request_id uuid not null default gen_random_uuid() unique,
  add column preferences jsonb,
  add column assumptions jsonb;

-- Do not invent missing preferences or historical prices for legacy reports.
alter table public.reports add constraint report_snapshot_required check (
  preferences is not null and jsonb_typeof(preferences) = 'object'
  and assumptions is not null and jsonb_typeof(assumptions) = 'object'
  and jsonb_typeof(workloads) = 'array' and jsonb_typeof(results) = 'object'
  and created_at is not null
) not valid;

alter table public.leads
  add column intent text check (intent in ('save_report','request_call','price_alert')),
  drop constraint if exists leads_report_id_email_key;
-- Unknown historic intent stays null. Never infer consent.
alter table public.leads add constraint lead_fields_required check (
  intent is not null and created_at is not null
  and email = lower(btrim(email)) and length(email) between 3 and 254
  and length(company_name) <= 120 and length(role) <= 80 and length(spend_band) <= 60
) not valid;
create unique index leads_report_email_intent
  on public.leads (report_id, lower(btrim(email)), intent);
create index reports_created_at_idx on public.reports(created_at desc);
create index leads_intent_created_at_idx on public.leads(intent, created_at desc);

alter table public.reports enable row level security;
alter table public.leads enable row level security;
revoke all on public.reports, public.leads from public, anon, authenticated, service_role;
grant select, insert on public.reports to service_role;
grant insert on public.leads to service_role;
-- No client policies. Backend service_role bypasses RLS but has no update/delete grants.
notify pgrst, 'reload schema';
commit;
