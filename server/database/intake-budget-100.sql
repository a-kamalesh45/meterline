-- Apply once after phase11.sql. Existing balances, holds and RPC grants are preserved.
begin;

-- PostgreSQL names the original multi-column CHECK llm_usage_check.
alter table public.llm_usage
  drop constraint llm_usage_check,
  add constraint llm_usage_check check (spent_usd + reserved_usd <= 100);

create or replace function public.reserve_llm(p_micro bigint,p_cap bigint,p_model text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  d date := (clock_timestamp() at time zone 'UTC')::date;
  amount_usd numeric := p_micro * 0.000001;
  ticket uuid;
  t timestamp;
begin
  if p_micro is null or p_micro <= 0 or p_cap is null or p_cap not between 1 and 100000000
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

commit;
