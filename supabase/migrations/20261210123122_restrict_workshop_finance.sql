drop policy office_read on public.parts;
create policy admin_read on public.parts for select to authenticated
  using ((select motorflow_private.staff_role()) = 'admin');

drop policy office_read on public.inventory_movements;
create policy admin_read on public.inventory_movements for select to authenticated
  using ((select motorflow_private.staff_role()) = 'admin');

drop policy office_read on public.suppliers;
create policy admin_read on public.suppliers for select to authenticated
  using ((select motorflow_private.staff_role()) = 'admin');

create or replace function public.dashboard_finance(range_start date, range_end date, bucket text)
returns table(bucket_date date, income numeric, cost numeric)
language sql stable set search_path = '' as $$
  with ledger as (
    select paid_at stamp, amount income, 0::numeric cost from public.payments p
    join public.invoices i on i.id = p.invoice_id and i.status <> 'void'
    where paid_at >= range_start::timestamp at time zone 'America/Tegucigalpa'
      and paid_at < range_end::timestamp at time zone 'America/Tegucigalpa'
    union all
    select created_at, 0, -quantity_delta * unit_cost from public.inventory_movements
    where kind = 'consumption'
      and created_at >= range_start::timestamp at time zone 'America/Tegucigalpa'
      and created_at < range_end::timestamp at time zone 'America/Tegucigalpa'
  )
  select date_trunc(case when bucket = 'month' then 'month' else 'day' end, stamp at time zone 'America/Tegucigalpa')::date,
    sum(ledger.income), sum(ledger.cost) from ledger
  where (select motorflow_private.staff_role()) = 'admin'
  group by 1 order by 1;
$$;

create or replace function public.dashboard_alerts()
returns table (low_stock bigint, pending_balance numeric) language sql stable set search_path = '' as $$
  select (select count(*) from public.parts where active and stock <= minimum_stock),
    (select coalesce(sum(i.total - coalesce(p.amount, 0)), 0)
      from public.invoices i left join lateral (select sum(amount) amount from public.payments where invoice_id = i.id) p on true
      where i.status in ('pending','partial'))
  where (select motorflow_private.staff_role()) = 'admin';
$$;
