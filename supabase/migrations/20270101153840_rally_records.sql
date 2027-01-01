-- A single campus with transactional row deltas. Only the server holds the
-- random bearer credential. No grants to individual application tables.
create schema rally_private;
revoke all on schema rally_private from public, anon, authenticated;
create table rally_private.campus (
  singleton boolean primary key default true check (singleton),
  revision bigint not null default 0,
  credential_hash text check (length(credential_hash)=64),
  format integer not null default 1,
  sequences jsonb not null default '[]'
);
insert into rally_private.campus default values;
create table rally_private.records (
  relation text not null check (relation ~ '^[a-z_]+$'),
  row_id bigint not null,
  fields jsonb not null check (jsonb_typeof(fields)='object'),
  primary key (relation, row_id)
);
alter table rally_private.campus enable row level security;
alter table rally_private.records enable row level security;
revoke all on all tables in schema rally_private from public, anon, authenticated;

create function rally_private.authorized() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(credential_hash =
    encode(sha256(convert_to(current_setting('request.headers', true)::jsonb ->> 'x-rally-server', 'UTF8')), 'hex'),false)
  from rally_private.campus where singleton
$$;

-- Every accepted mutation, including cascades, sequence counters and queued
-- notifications, commits in the same transaction. Reject stale writers.
create function rally_private.exchange(op text, expected bigint, delta jsonb, counters jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  head rally_private.campus%rowtype;
  result jsonb;
begin
  if rally_private.authorized() is not true then
    raise insufficient_privilege using message = 'Server authorization required';
  end if;
  if op = 'write' then
    update rally_private.campus set revision=revision+1, sequences=counters
      where singleton and revision=expected and format=1 returning * into head;
    if not found then return '{"conflict":true}'::jsonb; end if;
    delete from rally_private.records r using jsonb_to_recordset(delta)
      as d(relation text,row_id bigint,fields jsonb)
      where d.fields is null and r.relation=d.relation and r.row_id=d.row_id;
    insert into rally_private.records(relation,row_id,fields)
      select d.relation,d.row_id,d.fields from jsonb_to_recordset(delta)
        as d(relation text,row_id bigint,fields jsonb) where d.fields is not null
      on conflict(relation,row_id) do update set fields=excluded.fields;
    return jsonb_build_object('revision',head.revision);
  elsif op = 'read' then
    select jsonb_build_object('revision',c.revision,'format',c.format,
      'sequences',c.sequences,'rows',case when c.revision is distinct from expected then
        (select coalesce(jsonb_agg(r order by relation,row_id),'[]'::jsonb) from rally_private.records r)
      end) into result from rally_private.campus c where singleton;
    return result;
  end if;
  raise exception 'Unknown operation';
end $$;

create function public.rally_exchange(op text, expected bigint default null,
  delta jsonb default null, counters jsonb default null)
returns jsonb language sql security invoker set search_path = '' as $$
  select rally_private.exchange(op,expected,delta,counters)
$$;
revoke all on all functions in schema rally_private from public,anon,authenticated;
revoke all on function public.rally_exchange(text,bigint,jsonb,jsonb) from public,anon,authenticated;
grant usage on schema rally_private to anon;
grant execute on function rally_private.exchange(text,bigint,jsonb,jsonb) to anon;
grant execute on function public.rally_exchange(text,bigint,jsonb,jsonb) to anon;
grant execute on function rally_private.authorized() to anon;

insert into storage.buckets(id,name,public,file_size_limit)
  values ('rally-files','rally-files',false,2000000);
create policy rally_read on storage.objects for select to anon
  using (bucket_id='rally-files' and (select rally_private.authorized()));
create policy rally_insert on storage.objects for insert to anon
  with check (bucket_id='rally-files' and (select rally_private.authorized()));
create policy rally_remove on storage.objects for delete to anon
  using (bucket_id='rally-files' and (select rally_private.authorized()));
