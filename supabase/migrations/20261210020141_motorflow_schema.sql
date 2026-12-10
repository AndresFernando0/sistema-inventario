create schema motorflow_private;
revoke all on schema motorflow_private from public;
grant usage on schema motorflow_private to authenticated;

create type public.staff_role as enum ('admin', 'reception', 'mechanic');
create type public.order_status as enum ('received','diagnosis','approval','approved','repair','ready','done','cancelled');
create type public.estimate_status as enum ('draft','pending','approved','rejected','expired');
create type public.invoice_status as enum ('pending','partial','paid','void');
create type public.payment_method as enum ('cash','card','transfer','other');
create type public.stock_kind as enum ('entry','exit','adjustment','consumption');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (length(btrim(full_name)) between 2 and 120),
  role public.staff_role not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(btrim(full_name)) between 2 and 120),
  document text unique check (document is null or length(btrim(document)) between 3 and 35),
  phone text not null check (length(btrim(phone)) between 7 and 35),
  email text check (email is null or (length(email) <= 254 and position('@' in email) > 1)),
  address text check (length(address) <= 250),
  notes text check (length(notes) <= 2000),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id),
  plate text not null unique check (plate ~ '^[A-Z0-9]{3,15}$'),
  vin text unique check (vin ~ '^[A-HJ-NPR-Z0-9]{17}$'),
  make text not null check (length(btrim(make)) between 1 and 60),
  model text not null check (length(btrim(model)) between 1 and 60),
  model_year smallint not null check (model_year between 1886 and 2100),
  color text check (length(color) <= 60),
  vehicle_type text check (length(vehicle_type) <= 60),
  fuel text check (length(fuel) <= 60),
  transmission text check (length(transmission) <= 60),
  mileage integer not null default 0 check (mileage between 0 and 9999999),
  notes text check (length(notes) <= 2000),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.vehicle_photos (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id),
  object_path text not null unique check (split_part(object_path, '/', 1) = vehicle_id::text),
  created_at timestamptz not null default now()
);
create table public.vehicle_mileage (
  id bigint generated always as identity primary key,
  vehicle_id uuid not null references public.vehicles(id),
  mileage integer not null check (mileage >= 0),
  recorded_by uuid references public.profiles(id) on delete set null,
  recorded_at timestamptz not null default now()
);

create table public.mechanics (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  full_name text not null check (length(btrim(full_name)) between 2 and 120),
  document text unique check (document is null or length(btrim(document)) between 3 and 35),
  phone text not null check (length(btrim(phone)) between 7 and 35),
  email text check (email is null or (length(email) <= 254 and position('@' in email) > 1)),
  specialty text not null check (length(btrim(specialty)) between 2 and 120),
  hired_on date not null default current_date,
  available boolean not null default true,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 120),
  category text not null check (length(btrim(category)) between 2 and 100),
  description text check (length(description) <= 2000),
  base_price numeric(12,2) not null check (base_price >= 0),
  duration_minutes integer not null check (duration_minutes between 1 and 14400),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index services_lower_name_uidx on public.services (lower(btrim(name)));

create table public.work_orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity unique,
  vehicle_id uuid not null references public.vehicles(id),
  received_at timestamptz not null default now(),
  intake_mileage integer not null check (intake_mileage >= 0),
  reason text not null check (length(btrim(reason)) between 2 and 2000),
  reported_issues text,
  diagnosis text,
  due_at timestamptz check (due_at >= received_at),
  completed_at timestamptz,
  status public.order_status not null default 'received',
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  progress smallint not null default 0 check (progress between 0 and 100),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.work_order_mechanics (
  order_id uuid not null references public.work_orders(id),
  mechanic_id uuid not null references public.mechanics(id),
  assigned_at timestamptz not null default now(),
  primary key (order_id, mechanic_id)
);
create table public.work_order_services (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.work_orders(id),
  service_id uuid not null references public.services(id),
  description text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0)
);
create table public.work_order_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.work_orders(id),
  previous_status public.order_status,
  status public.order_status not null,
  changed_by uuid references public.profiles(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id),
  service_id uuid not null references public.services(id),
  mechanic_id uuid references public.mechanics(id),
  order_id uuid unique references public.work_orders(id),
  starts_at timestamptz not null,
  duration_minutes integer not null check (duration_minutes between 1 and 14400),
  notes text,
  status text not null default 'scheduled' check (status in ('scheduled','confirmed','completed','cancelled','converted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 120),
  tax_id text unique,
  contact text,
  phone text,
  email text,
  address text,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.parts (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid references public.suppliers(id),
  sku text not null unique,
  name text not null,
  description text,
  category text not null,
  brand text,
  unit_cost numeric(12,2) not null check (unit_cost >= 0),
  sale_price numeric(12,2) not null check (sale_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  minimum_stock integer not null default 0 check (minimum_stock >= 0),
  location text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.work_order_parts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.work_orders(id),
  part_id uuid not null references public.parts(id),
  description text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  unique (id, part_id)
);
create table public.inventory_movements (
  id uuid primary key,
  part_id uuid not null references public.parts(id),
  order_part_id uuid unique,
  kind public.stock_kind not null,
  quantity_delta integer not null check (quantity_delta <> 0),
  unit_cost numeric(12,2) not null check (unit_cost >= 0),
  actor_id uuid references public.profiles(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  foreign key (order_part_id, part_id) references public.work_order_parts(id, part_id),
  check ((kind = 'entry' and quantity_delta > 0 and order_part_id is null)
      or (kind = 'exit' and quantity_delta < 0 and order_part_id is null)
      or (kind = 'adjustment' and order_part_id is null)
      or (kind = 'consumption' and quantity_delta < 0 and order_part_id is not null))
);

create table public.estimates (
  id uuid primary key default gen_random_uuid(),
  estimate_number bigint generated always as identity unique,
  order_id uuid not null references public.work_orders(id),
  issued_at timestamptz not null default now(),
  valid_until date,
  status public.estimate_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number bigint generated always as identity unique,
  order_id uuid not null references public.work_orders(id),
  issued_at timestamptz not null default now(),
  status public.invoice_status not null default 'pending',
  total numeric(12,2) not null check (total >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.estimate_items (
  id uuid primary key default gen_random_uuid(),
  estimate_id uuid not null references public.estimates(id),
  description text not null,
  quantity numeric(12,3) not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  discount numeric(12,2) not null default 0 check (discount >= 0 and discount <= quantity * unit_price),
  tax_rate numeric(5,2) not null default 0 check (tax_rate between 0 and 100),
  total numeric(12,2) generated always as (round((quantity * unit_price - discount) * (1 + tax_rate / 100), 2)) stored
);
create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id),
  description text not null,
  quantity numeric(12,3) not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  discount numeric(12,2) not null default 0 check (discount >= 0 and discount <= quantity * unit_price),
  tax_rate numeric(5,2) not null default 0 check (tax_rate between 0 and 100),
  total numeric(12,2) generated always as (round((quantity * unit_price - discount) * (1 + tax_rate / 100), 2)) stored
);
create table public.payments (
  id uuid primary key,
  invoice_id uuid not null references public.invoices(id),
  amount numeric(12,2) not null check (amount > 0),
  method public.payment_method not null,
  recorded_by uuid references public.profiles(id) on delete set null,
  paid_at timestamptz not null default now()
);

create table public.workshop_settings (
  id boolean primary key default true check (id),
  name text not null,
  currency char(3) not null default 'HNL',
  time_zone text not null default 'America/Tegucigalpa',
  tax_rate numeric(5,2) not null default 0 check (tax_rate between 0 and 100),
  address text,
  phone text,
  email text,
  logo_path text,
  updated_at timestamptz not null default now()
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.audit_logs (
  id bigint generated always as identity primary key,
  table_name text not null,
  row_id text not null,
  action text not null check (action in ('INSERT','UPDATE','DELETE')),
  actor_id uuid,
  changed_at timestamptz not null default now(),
  before_data jsonb,
  after_data jsonb
);

create index customers_name_idx on public.customers (full_name, id);
create index vehicles_customer_idx on public.vehicles (customer_id);
create index vehicles_make_idx on public.vehicles (make, id);
create index vehicle_photos_vehicle_idx on public.vehicle_photos (vehicle_id);
create index vehicle_mileage_vehicle_idx on public.vehicle_mileage (vehicle_id, recorded_at desc);
create index mechanics_name_idx on public.mechanics (full_name, id);
create index services_name_idx on public.services (name, id);
create index services_category_idx on public.services (category);
create index orders_vehicle_idx on public.work_orders (vehicle_id, received_at desc);
create index orders_status_idx on public.work_orders (status, received_at desc);
create index orders_recent_idx on public.work_orders (received_at desc);
create index orders_completed_idx on public.work_orders (completed_at) where completed_at is not null;
create index order_mechanics_mechanic_idx on public.work_order_mechanics (mechanic_id, order_id);
create index order_services_order_idx on public.work_order_services (order_id);
create index order_services_service_idx on public.work_order_services (service_id);
create index order_history_order_idx on public.work_order_history (order_id, created_at desc);
create index appointments_date_idx on public.appointments (starts_at) where status in ('scheduled','confirmed');
create index appointments_vehicle_idx on public.appointments (vehicle_id);
create index appointments_mechanic_idx on public.appointments (mechanic_id);
create index parts_supplier_idx on public.parts (supplier_id);
create index order_parts_order_idx on public.work_order_parts (order_id);
create index order_parts_part_idx on public.work_order_parts (part_id);
create index movements_part_idx on public.inventory_movements (part_id, created_at desc);
create index movement_cost_date_idx on public.inventory_movements (created_at) where kind = 'consumption';
create index estimates_order_idx on public.estimates (order_id);
create index estimate_items_estimate_idx on public.estimate_items (estimate_id);
create index invoices_order_idx on public.invoices (order_id);
create index invoice_items_invoice_idx on public.invoice_items (invoice_id);
create index payments_invoice_idx on public.payments (invoice_id);
create index payments_date_idx on public.payments (paid_at);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index audit_record_idx on public.audit_logs (table_name, row_id, changed_at desc);
create function motorflow_private.staff_role() returns public.staff_role
language sql stable security definer set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid()) and active
$$;

create function motorflow_private.assigned(target uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.work_order_mechanics a
    join public.mechanics m on m.id = a.mechanic_id
    where a.order_id = target and m.profile_id = (select auth.uid()) and m.active
  ) and motorflow_private.staff_role() = 'mechanic'
$$;

create function motorflow_private.can_read_vehicle(target uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(motorflow_private.staff_role() in ('admin','reception'), false)
    or exists (select 1 from public.work_orders o where o.vehicle_id = target and motorflow_private.assigned(o.id))
$$;

create function motorflow_private.own_mechanic(target uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select motorflow_private.staff_role() = 'mechanic'
    and exists (select 1 from public.mechanics m where m.id = target and m.profile_id = (select auth.uid()) and m.active)
$$;

revoke execute on all functions in schema motorflow_private from public;
grant execute on function motorflow_private.staff_role(), motorflow_private.assigned(uuid),
  motorflow_private.can_read_vehicle(uuid), motorflow_private.own_mechanic(uuid) to authenticated;

do $$
declare entry text;
begin
  foreach entry in array array[
    'profiles','customers','vehicles','vehicle_photos','vehicle_mileage','mechanics','services',
    'work_orders','work_order_mechanics','work_order_services','work_order_history','appointments',
    'suppliers','parts','work_order_parts','inventory_movements','estimates','estimate_items',
    'invoices','invoice_items','payments','workshop_settings','notifications','audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security', entry);
    execute format('revoke all on public.%I from anon, authenticated', entry);
    execute format('grant select on public.%I to authenticated', entry);
  end loop;

  foreach entry in array array['customers','vehicles','vehicle_photos','services','mechanics'] loop
    execute format(
      'create policy office_read on public.%I for select to authenticated using ((select motorflow_private.staff_role()) in (%L,%L))',
      entry, 'admin', 'reception'
    );
    execute format('grant insert, update on public.%I to authenticated', entry);
  end loop;

  foreach entry in array array['customers','vehicles','vehicle_photos'] loop
    execute format('create policy office_insert on public.%I for insert to authenticated with check ((select motorflow_private.staff_role()) in (%L,%L))', entry, 'admin', 'reception');
    execute format('create policy office_update on public.%I for update to authenticated using ((select motorflow_private.staff_role()) in (%L,%L)) with check ((select motorflow_private.staff_role()) in (%L,%L))', entry, 'admin', 'reception', 'admin', 'reception');
  end loop;

  foreach entry in array array['services','mechanics'] loop
    execute format('create policy admin_insert on public.%I for insert to authenticated with check ((select motorflow_private.staff_role()) = %L)', entry, 'admin');
    execute format('create policy admin_update on public.%I for update to authenticated using ((select motorflow_private.staff_role()) = %L) with check ((select motorflow_private.staff_role()) = %L)', entry, 'admin', 'admin');
  end loop;

  foreach entry in array array['suppliers','parts','inventory_movements','estimates','estimate_items','invoices','invoice_items','payments'] loop
    execute format('create policy office_read on public.%I for select to authenticated using ((select motorflow_private.staff_role()) in (%L,%L))', entry, 'admin', 'reception');
  end loop;

  foreach entry in array array['work_order_mechanics','work_order_services','work_order_parts','work_order_history'] loop
    execute format('create policy order_read on public.%I for select to authenticated using ((select motorflow_private.staff_role()) in (%L,%L) or motorflow_private.assigned(order_id))', entry, 'admin', 'reception');
  end loop;
end
$$;

create policy profiles_read on public.profiles for select to authenticated
using ((id = (select auth.uid()) and active) or (select motorflow_private.staff_role()) = 'admin');
grant update (full_name, role, active) on public.profiles to authenticated;
create policy profiles_manage_other on public.profiles for update to authenticated
using (id <> (select auth.uid()) and (select motorflow_private.staff_role()) = 'admin')
with check (id <> (select auth.uid()) and (select motorflow_private.staff_role()) = 'admin');

create policy assigned_vehicles on public.vehicles for select to authenticated
using (motorflow_private.can_read_vehicle(id));
create policy assigned_photos on public.vehicle_photos for select to authenticated
using (motorflow_private.can_read_vehicle(vehicle_id));
create policy mileage_read on public.vehicle_mileage for select to authenticated
using (motorflow_private.can_read_vehicle(vehicle_id));
create policy mechanic_self on public.mechanics for select to authenticated
using (profile_id = (select auth.uid()) and (select motorflow_private.staff_role()) = 'mechanic');
create policy services_read_mechanic on public.services for select to authenticated
using ((select motorflow_private.staff_role()) = 'mechanic' and active);
create policy orders_read on public.work_orders for select to authenticated
using ((select motorflow_private.staff_role()) in ('admin','reception') or motorflow_private.assigned(id));
create policy appointments_read on public.appointments for select to authenticated
using ((select motorflow_private.staff_role()) in ('admin','reception') or motorflow_private.own_mechanic(mechanic_id));
create policy settings_read on public.workshop_settings for select to authenticated
using ((select motorflow_private.staff_role()) is not null);
create policy notifications_own on public.notifications for select to authenticated
using (user_id = (select auth.uid()) and (select motorflow_private.staff_role()) is not null);
create policy audit_admin_read on public.audit_logs for select to authenticated
using ((select motorflow_private.staff_role()) = 'admin');

create function motorflow_private.touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = statement_timestamp();
  return new;
end $$;

create function motorflow_private.audit_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare before_row jsonb; after_row jsonb;
begin
  if tg_op <> 'INSERT' then before_row := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then after_row := to_jsonb(new); end if;
  insert into public.audit_logs(table_name, row_id, action, actor_id, before_data, after_data)
  values (tg_table_name, coalesce(after_row->>'id', before_row->>'id', after_row->>'order_id', before_row->>'order_id'),
    tg_op, auth.uid(), before_row, after_row);
  return null;
end $$;

create function motorflow_private.record_mileage() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.mileage < old.mileage then
    raise check_violation using message = 'El kilometraje no puede disminuir';
  end if;
  if tg_op = 'INSERT' or new.mileage <> old.mileage then
    insert into public.vehicle_mileage(vehicle_id, mileage, recorded_by)
    values (new.id, new.mileage, auth.uid());
  end if;
  return new;
end $$;
create trigger vehicles_mileage after insert or update of mileage on public.vehicles
for each row execute function motorflow_private.record_mileage();

create function motorflow_private.record_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status <> old.status then
    insert into public.work_order_history(order_id, previous_status, status, changed_by, notes)
    values(new.id, case when tg_op = 'UPDATE' then old.status end, new.status, auth.uid(), new.notes);
  end if;
  return new;
end $$;
create trigger work_order_status after insert or update of status on public.work_orders
for each row execute function motorflow_private.record_status();

do $$
declare entry text;
begin
  foreach entry in array array['profiles','customers','vehicles','mechanics','services','work_orders','appointments','suppliers','parts','estimates','invoices','workshop_settings'] loop
    execute format('create trigger touch before update on public.%I for each row execute function motorflow_private.touch()', entry);
  end loop;
  foreach entry in array array['profiles','customers','vehicles','vehicle_photos','mechanics','services','work_orders','work_order_mechanics','work_order_services','work_order_parts','appointments','suppliers','parts','inventory_movements','estimates','estimate_items','invoices','invoice_items','payments','workshop_settings'] loop
    execute format('create trigger audit_change after insert or update or delete on public.%I for each row execute function motorflow_private.audit_change()', entry);
  end loop;
end $$;

revoke execute on function motorflow_private.touch(), motorflow_private.audit_change(),
  motorflow_private.record_mileage(), motorflow_private.record_status() from public;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vehicle-photos','vehicle-photos',false,5242880,array['image/jpeg','image/png','image/webp']);
create policy vehicle_objects_select on storage.objects for select to authenticated
using (bucket_id = 'vehicle-photos' and exists (
  select 1 from public.vehicles v
  where v.id::text = split_part(name, '/', 1) and motorflow_private.can_read_vehicle(v.id)
));
create policy vehicle_objects_insert on storage.objects for insert to authenticated
with check (bucket_id = 'vehicle-photos'
  and (select motorflow_private.staff_role()) in ('admin','reception')
  and exists (select 1 from public.vehicles v where v.id::text = split_part(name, '/', 1)));
create policy vehicle_objects_cleanup on storage.objects for delete to authenticated
using (bucket_id = 'vehicle-photos'
  and (select motorflow_private.staff_role()) in ('admin','reception')
  and not exists (select 1 from public.vehicle_photos p where p.object_path = name));

create function motorflow_private.move_inventory(
  request_id uuid, target_part uuid, movement_kind public.stock_kind, delta integer, target_order_part uuid, memo text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare part_row public.parts; previous public.inventory_movements; consumption public.work_order_parts;
begin
  if motorflow_private.staff_role() is distinct from 'admin' then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended(request_id::text, 0));
  select * into previous from public.inventory_movements where id = request_id;
  if found then
    if (previous.part_id, previous.kind, previous.quantity_delta, previous.order_part_id)
      is distinct from (target_part, movement_kind, delta, target_order_part) then
      raise check_violation using message = 'La solicitud ya se utilizó con otros datos';
    end if;
    return request_id;
  end if;
  select * into strict part_row from public.parts where id = target_part and active for update;
  if movement_kind = 'consumption' then
    select * into strict consumption from public.work_order_parts
    where id = target_order_part and part_id = target_part;
    if delta <> -consumption.quantity then raise check_violation using message = 'Cantidad distinta al consumo autorizado'; end if;
  end if;
  if part_row.stock + delta < 0 then raise check_violation using message = 'Existencias insuficientes'; end if;
  insert into public.inventory_movements(id, part_id, order_part_id, kind, quantity_delta, unit_cost, actor_id, notes)
  values(request_id, target_part, target_order_part, movement_kind, delta, part_row.unit_cost, auth.uid(), memo);
  update public.parts set stock = stock + delta where id = target_part;
  return request_id;
end $$;

create function public.move_inventory(
  request_id uuid, target_part uuid, movement_kind public.stock_kind, delta integer, target_order_part uuid default null, memo text default null
) returns uuid language sql set search_path = '' as $$
  select motorflow_private.move_inventory(request_id, target_part, movement_kind, delta, target_order_part, memo);
$$;

create function motorflow_private.record_payment(
  request_id uuid, target_invoice uuid, paid_amount numeric, paid_method public.payment_method
) returns uuid language plpgsql security definer set search_path = '' as $$
declare invoice_row public.invoices; previous public.payments; already_paid numeric;
begin
  if coalesce(motorflow_private.staff_role() in ('admin','reception'), false) = false then
    raise insufficient_privilege;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(request_id::text, 1));
  select * into previous from public.payments where id = request_id;
  if found then
    if (previous.invoice_id, previous.amount, previous.method) is distinct from (target_invoice, paid_amount, paid_method) then
      raise check_violation using message = 'La solicitud ya se utilizó con otros datos';
    end if;
    return request_id;
  end if;
  select * into strict invoice_row from public.invoices where id = target_invoice for update;
  select coalesce(sum(amount),0) into already_paid from public.payments where invoice_id = target_invoice;
  if invoice_row.status in ('void','paid') or paid_amount <= 0
    or paid_amount <> round(paid_amount, 2) or already_paid + paid_amount > invoice_row.total then
    raise check_violation using message = 'El pago supera el saldo o el comprobante no admite pagos';
  end if;
  insert into public.payments(id, invoice_id, amount, method, recorded_by)
  values(request_id, target_invoice, paid_amount, paid_method, auth.uid());
  update public.invoices set status = case when already_paid + paid_amount = total then 'paid'::public.invoice_status else 'partial'::public.invoice_status end where id = target_invoice;
  return request_id;
end $$;

create function public.record_payment(request_id uuid, target_invoice uuid, paid_amount numeric, paid_method public.payment_method)
returns uuid language sql set search_path = '' as $$
  select motorflow_private.record_payment(request_id, target_invoice, paid_amount, paid_method);
$$;

revoke execute on function public.move_inventory(uuid,uuid,public.stock_kind,integer,uuid,text),
  public.record_payment(uuid,uuid,numeric,public.payment_method) from public, anon;
revoke execute on function motorflow_private.move_inventory(uuid,uuid,public.stock_kind,integer,uuid,text),
  motorflow_private.record_payment(uuid,uuid,numeric,public.payment_method) from public;
grant execute on function public.move_inventory(uuid,uuid,public.stock_kind,integer,uuid,text),
  public.record_payment(uuid,uuid,numeric,public.payment_method),
  motorflow_private.move_inventory(uuid,uuid,public.stock_kind,integer,uuid,text),
  motorflow_private.record_payment(uuid,uuid,numeric,public.payment_method) to authenticated;

create function public.dashboard_finance(range_start date, range_end date, bucket text)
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
    sum(ledger.income), sum(ledger.cost) from ledger group by 1 order by 1;
$$;

create function public.dashboard_workload()
returns table (status public.order_status, order_count bigint, vehicles bigint) language sql stable set search_path = '' as $$
  select o.status, count(*), count(distinct o.vehicle_id)
  from public.work_orders o where o.status not in ('done','cancelled') group by grouping sets ((o.status), ());
$$;

create function public.dashboard_alerts()
returns table (low_stock bigint, pending_balance numeric) language sql stable set search_path = '' as $$
  select (select count(*) from public.parts where active and stock <= minimum_stock),
    (select coalesce(sum(i.total - coalesce(p.amount, 0)), 0)
      from public.invoices i left join lateral (select sum(amount) amount from public.payments where invoice_id = i.id) p on true
      where i.status in ('pending','partial'));
$$;
revoke execute on function public.dashboard_finance(date,date,text), public.dashboard_workload(), public.dashboard_alerts() from public, anon;
grant execute on function public.dashboard_finance(date,date,text), public.dashboard_workload(), public.dashboard_alerts() to authenticated;

grant select, insert, update on public.profiles to service_role;
