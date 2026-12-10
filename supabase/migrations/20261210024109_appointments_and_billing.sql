grant insert (vehicle_id,service_id,mechanic_id,starts_at,duration_minutes,notes,status),
  update (vehicle_id,service_id,mechanic_id,starts_at,duration_minutes,notes,status)
  on public.appointments to authenticated;
create policy appointments_office_insert on public.appointments for insert to authenticated
with check ((select motorflow_private.staff_role()) in ('admin','reception') and status in ('scheduled','confirmed'));
create policy appointments_office_update on public.appointments for update to authenticated
using ((select motorflow_private.staff_role()) in ('admin','reception') and status in ('scheduled','confirmed'))
with check ((select motorflow_private.staff_role()) in ('admin','reception') and status in ('scheduled','confirmed','completed','cancelled'));

create function motorflow_private.validate_appointment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status not in ('scheduled','confirmed') then return new; end if;
  perform 1 from public.vehicles v join public.customers c on c.id = v.customer_id
    where v.id = new.vehicle_id and v.active and c.active for share of v,c;
  if not found then raise check_violation using message = 'El vehículo y su propietario deben estar activos'; end if;
  perform 1 from public.services s where s.id = new.service_id and s.active for share;
  if not found then raise check_violation using message = 'El servicio debe estar activo'; end if;
  if new.mechanic_id is not null then
    perform 1 from public.mechanics m where m.id = new.mechanic_id and m.active for share;
    if not found then raise check_violation using message = 'El mecánico debe estar activo'; end if;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(new.vehicle_id::text, 20));
  if new.mechanic_id is not null then perform pg_advisory_xact_lock(hashtextextended(new.mechanic_id::text, 21)); end if;
  if exists (
    select 1 from public.appointments a
    where a.id <> new.id and a.status in ('scheduled','confirmed')
      and (a.vehicle_id = new.vehicle_id or a.mechanic_id = new.mechanic_id)
      and a.starts_at < new.starts_at + make_interval(mins => new.duration_minutes)
      and new.starts_at < a.starts_at + make_interval(mins => a.duration_minutes)
  ) then raise check_violation using message = 'El vehículo o mecánico ya tiene una cita en ese horario'; end if;
  return new;
end $$;
revoke execute on function motorflow_private.validate_appointment() from public;
create trigger validate_appointment before insert or update on public.appointments
for each row execute function motorflow_private.validate_appointment();

create function motorflow_private.convert_appointment(appointment_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare entry public.appointments; selected public.services; work_id uuid;
begin
  if not coalesce(motorflow_private.staff_role() in ('admin','reception'),false) then raise insufficient_privilege; end if;
  select * into strict entry from public.appointments where id = appointment_id for update;
  if entry.order_id is not null then return entry.order_id; end if;
  if entry.status not in ('scheduled','confirmed') then raise check_violation; end if;
  select * into strict selected from public.services where id = entry.service_id and active for share;
  work_id := motorflow_private.open_work_order(gen_random_uuid(),entry.vehicle_id,selected.name,'normal',entry.mechanic_id);
  insert into public.work_order_services(order_id,service_id,description,quantity,unit_price)
    values(work_id,selected.id,selected.name,1,selected.base_price);
  update public.appointments set status = 'converted',order_id = work_id where id = appointment_id;
  return work_id;
end $$;
create function public.convert_appointment(appointment_id uuid)
returns uuid language sql set search_path = '' as $$
  select motorflow_private.convert_appointment(appointment_id)
$$;

create function motorflow_private.add_order_service(target_order uuid, target_service uuid, units integer)
returns uuid language plpgsql security definer set search_path = '' as $$
declare entry public.work_orders; selected public.services; line_id uuid;
begin
  if not coalesce(motorflow_private.staff_role() in ('admin','reception'), false) then raise insufficient_privilege; end if;
  select * into strict entry from public.work_orders where id=target_order for update;
  if entry.status not in ('received','diagnosis','approval') or units not between 1 and 100 then
    raise check_violation using message = 'La orden o cantidad no admite nuevos servicios';
  end if;
  if exists(select 1 from public.estimates where order_id=target_order and status in ('pending','approved')) then
    raise check_violation using message = 'Ya existe un presupuesto pendiente o aprobado';
  end if;
  select * into strict selected from public.services where id=target_service and active for share;
  insert into public.work_order_services(order_id,service_id,description,quantity,unit_price)
    values(target_order,target_service,selected.name,units,selected.base_price) returning id into line_id;
  return line_id;
end $$;
create function public.add_order_service(target_order uuid,target_service uuid,units integer)
returns uuid language sql set search_path = '' as $$
  select motorflow_private.add_order_service(target_order,target_service,units)
$$;

create unique index estimates_one_open_idx on public.estimates(order_id) where status in ('pending','approved');
create unique index invoices_one_active_idx on public.invoices(order_id) where status <> 'void';

create function motorflow_private.issue_estimate(target_order uuid, valid_days integer)
returns uuid language plpgsql security definer set search_path = '' as $$
declare entry public.work_orders; estimate_id uuid; rate numeric;
begin
  if not coalesce(motorflow_private.staff_role() in ('admin','reception'), false) then raise insufficient_privilege; end if;
  select * into strict entry from public.work_orders where id=target_order for update;
  if entry.status not in ('diagnosis','approval') or valid_days not between 1 and 365 then raise check_violation; end if;
  select id into estimate_id from public.estimates where order_id=target_order and status in ('pending','approved');
  if found then return estimate_id; end if;
  if not exists(select 1 from public.work_order_services where order_id=target_order)
     and not exists(select 1 from public.work_order_parts where order_id=target_order) then
    raise check_violation using message = 'Agrega servicios o repuestos antes de presupuestar';
  end if;
  select coalesce((select tax_rate from public.workshop_settings where id),0) into rate;
  insert into public.estimates(order_id,valid_until,status)
    values(target_order,current_date+valid_days,'pending') returning id into estimate_id;
  insert into public.estimate_items(estimate_id,description,quantity,unit_price,tax_rate)
    select estimate_id,description,quantity,unit_price,rate from public.work_order_services where order_id=target_order
    union all select estimate_id,description,quantity,unit_price,rate from public.work_order_parts where order_id=target_order;
  if entry.status = 'diagnosis' then update public.work_orders set status='approval' where id=target_order; end if;
  return estimate_id;
end $$;
create function public.issue_estimate(target_order uuid,valid_days integer)
returns uuid language sql set search_path = '' as $$
  select motorflow_private.issue_estimate(target_order,valid_days)
$$;

create function motorflow_private.decide_estimate(target_estimate uuid, decision public.estimate_status)
returns uuid language plpgsql security definer set search_path = '' as $$
declare source public.estimates; entry public.work_orders;
begin
  if not coalesce(motorflow_private.staff_role() in ('admin','reception'), false) then raise insufficient_privilege; end if;
  select * into strict source from public.estimates where id=target_estimate;
  select * into strict entry from public.work_orders where id=source.order_id for update;
  select * into strict source from public.estimates where id=target_estimate for update;
  if decision not in ('approved','rejected','expired') or source.status <> 'pending' or entry.status <> 'approval' then raise check_violation; end if;
  if decision = 'approved' and source.valid_until < current_date then raise check_violation using message = 'El presupuesto está vencido'; end if;
  update public.estimates set status=decision where id=target_estimate;
  if decision = 'approved' then update public.work_orders set status='approved' where id=entry.id; end if;
  return target_estimate;
end $$;
create function public.decide_estimate(target_estimate uuid,decision public.estimate_status)
returns uuid language sql set search_path = '' as $$
  select motorflow_private.decide_estimate(target_estimate,decision)
$$;

create function motorflow_private.issue_invoice(target_order uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare entry public.work_orders; source public.estimates; invoice_id uuid; amount numeric;
begin
  if not coalesce(motorflow_private.staff_role() in ('admin','reception'), false) then raise insufficient_privilege; end if;
  select * into strict entry from public.work_orders where id=target_order for update;
  if entry.status not in ('ready','done') then raise check_violation using message = 'La orden aún no está lista para emitir un comprobante'; end if;
  select id into invoice_id from public.invoices where order_id=target_order and status <> 'void';
  if found then return invoice_id; end if;
  select * into strict source from public.estimates where order_id=target_order and status='approved';
  select coalesce(sum(i.total),0) into amount from public.estimate_items i where i.estimate_id=source.id;
  insert into public.invoices(order_id,total,status)
    values(target_order,amount,case when amount=0 then 'paid'::public.invoice_status else 'pending' end)
    returning id into invoice_id;
  insert into public.invoice_items(invoice_id,description,quantity,unit_price,discount,tax_rate)
    select invoice_id,description,quantity,unit_price,discount,tax_rate from public.estimate_items i where i.estimate_id=source.id;
  return invoice_id;
end $$;
create function public.issue_invoice(target_order uuid)
returns uuid language sql set search_path = '' as $$
  select motorflow_private.issue_invoice(target_order)
$$;

do $$
declare proc text;
begin
  foreach proc in array array[
    'convert_appointment(uuid)','add_order_service(uuid,uuid,integer)','issue_estimate(uuid,integer)',
    'decide_estimate(uuid,public.estimate_status)','issue_invoice(uuid)'
  ] loop
    execute 'revoke execute on function public.' || proc || ' from public, anon';
    execute 'revoke execute on function motorflow_private.' || proc || ' from public';
    execute 'grant execute on function public.' || proc || ', motorflow_private.' || proc || ' to authenticated';
  end loop;
end $$;
