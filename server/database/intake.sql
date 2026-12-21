-- Apply after schema.sql. Outstanding holds survive ambiguous failures.
begin;
create table public.intake_holds (
    id uuid primary key default gen_random_uuid(),
    usage_date date not null references public.llm_usage,
    amount numeric not null check (amount > 0)
);
alter table public.intake_holds enable row level security;

create function public.reserve_intake(amount_usd numeric, daily_cap numeric)
returns uuid language plpgsql security invoker set search_path = public as $$
declare
    d date := (now() at time zone 'UTC')::date;
    ticket uuid;
begin
    insert into llm_usage(usage_date) values (d) on conflict do nothing;
    update llm_usage set reserved_usd = reserved_usd + amount_usd,
        request_count = request_count + 1
    where usage_date = d and amount_usd > 0 and daily_cap <= 5
      and spent_usd + reserved_usd + amount_usd <= daily_cap;
    if not found then return null; end if;
    insert into intake_holds(usage_date, amount) values (d, amount_usd)
        returning id into ticket;
    return ticket;
end $$;

create function public.settle_intake(ticket uuid, charge numeric, tokens_in integer, tokens_out integer)
returns boolean language plpgsql security invoker set search_path = public as $$
declare
    hold intake_holds%rowtype;
begin
    delete from intake_holds where id = ticket and charge between 0 and amount
        and tokens_in >= 0 and tokens_out >= 0 returning * into hold;
    if not found then return false; end if;
    update llm_usage set reserved_usd = reserved_usd - hold.amount,
        spent_usd = spent_usd + charge, input_tokens = input_tokens + tokens_in,
        output_tokens = output_tokens + tokens_out where usage_date = hold.usage_date;
    if not found then raise exception 'Missing usage row'; end if;
    return true;
end $$;

revoke execute on function public.reserve_intake(numeric,numeric), public.settle_intake(uuid,numeric,integer,integer) from public, anon, authenticated;
grant execute on function public.reserve_intake(numeric,numeric), public.settle_intake(uuid,numeric,integer,integer) to service_role;
grant select,insert,delete on public.intake_holds to service_role;
grant select,insert,update on public.llm_usage to service_role;
commit;
