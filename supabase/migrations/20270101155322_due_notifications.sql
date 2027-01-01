-- The app delivers the work. Only wake a sleeping web process for an actual
-- due item. No credentials or user content leave Postgres in this request.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
alter table rally_private.campus add column wake_origin text
  check (wake_origin ~ '^https://[a-z0-9-]+[.]onrender[.]com$');

create function rally_private.wake_for_due_work() returns bigint
language plpgsql security invoker set search_path = '' as $$
declare
  origin text;
  local_now timestamp := now() at time zone 'Asia/Kolkata';
begin
  select wake_origin into origin from rally_private.campus where singleton;
  if origin is null then return null; end if;
  if exists (
    select 1 from rally_private.records
    where relation in ('outbox','event_alerts','places','email_invites')
    and case
      when relation='outbox' then fields->>'due'
      when relation='event_alerts' and fields->>'published' is null and fields->>'cancelled' is null then fields->>'due'
      when relation='places' and fields->>'status' in ('Offered','Resolve') then fields->>'expires'
      when relation='email_invites' and fields->>'revoked' is null then fields->>'expires'
    end between to_char(local_now - interval '4 minutes','YYYY-MM-DD"T"HH24:MI')
            and to_char(local_now,'YYYY-MM-DD"T"HH24:MI')
  ) then
    return net.http_get(url := origin || '/healthz', timeout_milliseconds := 90000);
  end if;
  return null;
end $$;
revoke all on function rally_private.wake_for_due_work() from public, anon, authenticated;
select cron.schedule('rally-due-work', '* * * * *', 'select rally_private.wake_for_due_work()');
select cron.schedule('rally-trim-job-history', '23 3 * * *', $cleanup$
  delete from cron.job_run_details where end_time < now() - interval '7 days'
    and jobid in (select jobid from cron.job where jobname in ('rally-due-work','rally-trim-job-history'))
$cleanup$);
