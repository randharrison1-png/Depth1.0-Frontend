-- Ship memory for the 3D globe (Supabase free tier). Apply once in the SQL editor.
create table public.ship_reports (
  mmsi text primary key,
  t bigint not null,            -- report time, epoch ms
  report jsonb not null
);
create index ship_reports_t on public.ship_reports (t);
alter table public.ship_reports enable row level security;
revoke all on public.ship_reports from anon, authenticated;

-- Save the latest real report per ship; drop reports older than 3 days.
create or replace function public.save_ships(rows jsonb)
returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  insert into ship_reports (mmsi, t, report)
  select r->>'mmsi', (r->>'time')::bigint, r
  from jsonb_array_elements(rows) r
  where r ? 'mmsi' and r ? 'time'
  on conflict (mmsi) do update set t = excluded.t, report = excluded.report
  where excluded.t > ship_reports.t;
  get diagnostics n = row_count;
  delete from ship_reports where t < (extract(epoch from now()) * 1000)::bigint - 3 * 86400000;
  return n;
end $$;

-- Ships last heard between since_ms and before_ms (i.e. that have left coverage).
create or replace function public.recent_ships(since_ms bigint, before_ms bigint)
returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(report order by t desc), '[]'::jsonb)
  from (select report, t from ship_reports where t >= since_ms and t < before_ms order by t desc limit 15000) s;
$$;

revoke all on function public.save_ships(jsonb) from public;
revoke all on function public.recent_ships(bigint, bigint) from public;
grant execute on function public.save_ships(jsonb) to anon;
grant execute on function public.recent_ships(bigint, bigint) to anon;
