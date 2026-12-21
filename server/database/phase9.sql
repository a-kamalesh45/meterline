-- Run once after phase8.sql. Zero attempts means no send has been requested.
begin;
alter table public.leads
  add column email_status text not null default 'pending'
    check (email_status in ('pending','sent','failed')),
  add column email_provider_id text,
  add column email_sent_at timestamptz,
  add column email_attempts integer not null default 0 check (email_attempts >= 0),
  add column email_first_attempt_at timestamptz,
  add column email_last_attempt_at timestamptz;

-- These functions are the only email state access granted to the backend.
create function public.claim_report_email(p_report uuid, p_email text, p_limit int, p_cooldown int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  item public.leads%rowtype;
  t timestamptz;
  delay integer;
begin
  if p_limit is null or p_limit not between 1 and 10 or
     p_cooldown is null or p_cooldown not between 15 and 3600 then
    raise exception 'Invalid retry policy';
  end if;
  select * into strict item from public.leads
    where report_id=p_report and email=p_email and intent='save_report'
    for update;
  t := clock_timestamp();
  if item.email_status = 'sent' then
    return jsonb_build_object('status','sent');
  end if;
  -- Resend keeps keys for 24 hours. Stop early even after a crash or timeout.
  if item.email_attempts >= p_limit or t >= item.email_first_attempt_at + interval '23 hours' then
    return jsonb_build_object('status',item.email_status,'limited',true);
  end if;
  delay := ceil(extract(epoch from item.email_last_attempt_at - t)) + p_cooldown;
  if delay > 0 then
    return jsonb_build_object('status',item.email_status,'retryAfter',delay);
  end if;
  update public.leads set email_attempts=email_attempts+1, email_status='pending',
    email_first_attempt_at=coalesce(email_first_attempt_at,t), email_last_attempt_at=t
    where id=item.id;
  return jsonb_build_object('status','claimed','id',item.id,'attempt',item.email_attempts+1);
end $$;

create function public.finish_report_email(p_id uuid, p_attempt int, p_status text, p_provider text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.leads set email_status=p_status, email_provider_id=p_provider,
    email_sent_at=case when p_status='sent' then clock_timestamp() end
  where id=p_id and intent='save_report' and email_status='pending'
    and email_attempts=p_attempt and p_attempt>0
    and ((p_status='sent' and length(p_provider)>0)
      or (p_status in ('failed','pending') and p_provider is null));
  return found;
end $$;
revoke all on function public.claim_report_email(uuid,text,int,int),
  public.finish_report_email(uuid,int,text,text) from public, anon, authenticated;
grant execute on function public.claim_report_email(uuid,text,int,int),
  public.finish_report_email(uuid,int,text,text) to service_role;
notify pgrst, 'reload schema';
commit;
