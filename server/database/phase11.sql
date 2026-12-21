-- Run after schema.sql and intake.sql, with the previous API stopped.
begin;
create table public.api_windows (
  scope text not null check (scope in ('intake','lead')),
  client_hash text not null check(length(client_hash)=64),
  utc_day date not null,
  window_start bigint not null,
  short_count integer not null check(short_count >= 0),
  daily_count integer not null check(daily_count >= 0),
  primary key(scope,client_hash,utc_day)
);
create index api_windows_expiry on public.api_windows(utc_day);
alter table public.api_windows enable row level security;
revoke all on public.api_windows from public, anon, authenticated, service_role;

create function public.consume_request(p_scope text,p_hash text,p_short int,p_daily int)
returns integer language plpgsql security definer set search_path='' as $$
declare
  epoch_s bigint := floor(extract(epoch from clock_timestamp()));
  day_key date := date '1970-01-01' + (epoch_s/86400)::int;
  span int := case when p_scope='intake' then 60 else 600 end;
  bucket bigint := epoch_s / span * span;
  r public.api_windows%rowtype;
begin
  if coalesce(p_short,0)<1 or coalesce(p_daily,0)<1 then raise exception 'Invalid limit'; end if;
  insert into public.api_windows values (p_scope,p_hash,day_key,bucket,0,0) on conflict do nothing;
  select * into strict r from public.api_windows
    where scope=p_scope and client_hash=p_hash and utc_day=day_key for update;
  if r.daily_count >= p_daily then return (86400 - epoch_s%86400)::int; end if;
  if r.window_start >= bucket and r.short_count >= p_short then
    return (r.window_start + span - epoch_s)::int;
  end if;
  update public.api_windows set daily_count=daily_count+1,
    short_count=case when window_start<bucket then 1 else short_count+1 end,
    window_start=greatest(window_start,bucket)
    where scope=p_scope and client_hash=p_hash and utc_day=day_key;
  return 0;
end $$;

-- Keep existing balances and outstanding holds, including uncertain legacy calls.
alter table public.intake_holds
  add column status text not null default 'reserved' check(status in ('reserved','settled')),
  add column model text,
  add column created_at timestamptz,
  add column settled_at timestamptz,
  add column input_tokens int,
  add column cached_tokens int,
  add column output_tokens int,
  add column reasoning_tokens int,
  add column charge numeric check(charge between 0 and amount);
create index intake_holds_day on public.intake_holds(usage_date,status);
-- Retire the old delete-on-settlement paths without dropping balances or history.
revoke execute on function public.reserve_intake(numeric,numeric),
  public.settle_intake(uuid,numeric,integer,integer) from service_role,public,anon,authenticated;
revoke all on public.llm_usage,public.intake_holds from public,anon,authenticated,service_role;

create function public.reserve_llm(p_micro bigint,p_cap bigint,p_model text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  d date := (clock_timestamp() at time zone 'UTC')::date;
  amount_usd numeric := p_micro * 0.000001;
  ticket uuid;
  t timestamp;
begin
  if p_micro is null or p_micro <= 0 or p_cap is null or p_cap not between 1 and 5000000
     or coalesce(length(p_model),0)=0 then raise exception 'Invalid reservation'; end if;
  insert into public.llm_usage(usage_date) values(d) on conflict do nothing;
  perform 1 from public.llm_usage where usage_date=d for update;
  t := clock_timestamp() at time zone 'UTC';
  if t::date<>d or t::time>=time '23:59:00' then return jsonb_build_object('status','rollover'); end if;
  update public.llm_usage set reserved_usd=reserved_usd+amount_usd,request_count=request_count+1
    where usage_date=d and spent_usd+reserved_usd+amount_usd<=p_cap*0.000001;
  if not found then return jsonb_build_object('status','full'); end if;
  insert into public.intake_holds(usage_date,amount,model,created_at)
    values(d,amount_usd,p_model,clock_timestamp()) returning id into ticket;
  return jsonb_build_object('status','reserved','ticket',ticket);
end $$;

create function public.settle_llm(p_ticket uuid,p_micro bigint,p_input int,p_cached int,p_output int,p_reasoning int)
returns boolean language plpgsql security definer set search_path='' as $$
declare
  h public.intake_holds%rowtype;
  actual numeric := p_micro*0.000001;
begin
  update public.intake_holds set status='settled',charge=actual,settled_at=clock_timestamp(),
    input_tokens=p_input,cached_tokens=p_cached,output_tokens=p_output,reasoning_tokens=p_reasoning
    where id=p_ticket and status='reserved' and model is not null
    and actual between 0.000001 and amount and p_input>0 and p_cached between 0 and p_input
    and p_reasoning between 0 and p_output returning * into h;
  if not found then return false; end if;
  update public.llm_usage set reserved_usd=reserved_usd-h.amount,spent_usd=spent_usd+actual,
    input_tokens=input_tokens+p_input,output_tokens=output_tokens+p_output
    where usage_date=h.usage_date;
  if not found then raise exception 'Missing balance'; end if;
  return true;
end $$;

revoke execute on function public.consume_request(text,text,int,int),
  public.reserve_llm(bigint,bigint,text),public.settle_llm(uuid,bigint,int,int,int,int)
  from public,anon,authenticated;
grant execute on function public.consume_request(text,text,int,int),
  public.reserve_llm(bigint,bigint,text),public.settle_llm(uuid,bigint,int,int,int,int)
  to service_role;
notify pgrst, 'reload schema';
commit;
