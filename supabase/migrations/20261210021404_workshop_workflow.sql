create function motorflow_private.customer_association() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.customer_id is distinct from old.customer_id then
    perform 1 from public.customers where id = new.customer_id and active for share;
    if not found then raise check_violation using message = 'El propietario debe estar activo'; end if;
  end if;
  return new;
end $$;
revoke execute on function motorflow_private.customer_association() from public;
create trigger vehicles_active_owner before insert or update of customer_id on public.vehicles
for each row execute function motorflow_private.customer_association();

create function motorflow_private.open_work_order(
  request_id uuid, target_vehicle uuid, intake_reason text, intake_priority text, assignee uuid
) returns uuid language plpgsql security definer set search_path = '' as $$
declare source public.vehicles; existing public.work_orders;
begin
  if not coalesce(motorflow_private.staff_role() in ('admin','reception'), false) then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended(request_id::text, 2));
  select * into existing from public.work_orders where id = request_id;
  if found then
    if (existing.vehicle_id, existing.reason, existing.priority) is distinct from (target_vehicle, btrim(intake_reason), intake_priority) then
      raise check_violation using message = 'La solicitud ya se utilizó con otros datos';
    end if;
    return existing.id;
  end if;

  select v.* into strict source from public.vehicles v join public.customers c on c.id = v.customer_id
    where v.id = target_vehicle and v.active and c.active for share of v,c;
  if assignee is not null then
    perform 1 from public.mechanics where id = assignee and active for share;
    if not found then raise check_violation using message = 'El mecánico no está activo'; end if;
  end if;
  insert into public.work_orders (id, vehicle_id, intake_mileage, reason, priority)
  values(request_id, source.id, source.mileage, btrim(intake_reason), intake_priority);
  if assignee is not null then
    insert into public.work_order_mechanics (order_id, mechanic_id) values (request_id, assignee);
  end if;
  return request_id;
end $$;

create function motorflow_private.update_work_order(
  target_order uuid, expected_status public.order_status, next_status public.order_status,
  diagnosis_text text, progress_value smallint, change_note text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  staff public.staff_role;
  current_order public.work_orders;
  permitted boolean;
begin
  staff := motorflow_private.staff_role();
  if staff is null or (staff = 'mechanic' and not motorflow_private.assigned(target_order)) then
    raise insufficient_privilege;
  end if;
  select * into strict current_order from public.work_orders where id = target_order for update;
  if current_order.status is distinct from expected_status then
    raise serialization_failure using message = 'El estado cambió. Recarga antes de continuar';
  end if;
  if current_order.status in ('done','cancelled') then
    raise check_violation using message = 'Una orden cerrada no puede modificarse';
  end if;
  permitted := next_status = current_order.status or case current_order.status
    when 'received' then next_status = 'diagnosis'
    when 'diagnosis' then next_status = 'approval'
    when 'approval' then next_status = 'approved'
    when 'approved' then next_status = 'repair'
    when 'repair' then next_status = 'ready'
    when 'ready' then next_status = 'done'
    else false end;
  permitted := permitted or (staff in ('admin','reception') and next_status = 'cancelled');
  if not coalesce(permitted, false) or (staff = 'mechanic' and next_status <> current_order.status
    and next_status not in ('diagnosis','approval','repair','ready')) then
    raise check_violation using message = 'Transición de estado no permitida';
  end if;
  if char_length(coalesce(diagnosis_text,'')) > 4000 or char_length(coalesce(change_note,'')) > 2000
    or progress_value not between 0 and 100 or progress_value is null then raise check_violation; end if;
  update public.work_orders
  set diagnosis = nullif(btrim(diagnosis_text),''),
      progress = case when next_status in ('ready','done') then 100 else progress_value end,
      notes = nullif(btrim(change_note),''),
      status = next_status,
      completed_at = case when next_status = 'ready' then coalesce(current_order.completed_at, now()) else current_order.completed_at end
  where id = target_order;
  return target_order;
end $$;

create function public.open_work_order(request_id uuid, target_vehicle uuid, intake_reason text, intake_priority text, assignee uuid default null)
returns uuid language sql set search_path = '' as $$
  select motorflow_private.open_work_order(request_id, target_vehicle, intake_reason, intake_priority, assignee)
$$;
create function public.update_work_order(target_order uuid, expected_status public.order_status, next_status public.order_status, diagnosis_text text, progress_value smallint, change_note text)
returns uuid language sql set search_path = '' as $$
  select motorflow_private.update_work_order(target_order, expected_status, next_status, diagnosis_text, progress_value, change_note)
$$;

revoke execute on function public.open_work_order(uuid, uuid, text, text, uuid),
  public.update_work_order(uuid, public.order_status, public.order_status, text, smallint, text) from public, anon;
revoke execute on function motorflow_private.open_work_order(uuid, uuid, text, text, uuid),
  motorflow_private.update_work_order(uuid, public.order_status, public.order_status, text, smallint, text) from public;
grant execute on function public.open_work_order(uuid, uuid, text, text, uuid),
  public.update_work_order(uuid, public.order_status, public.order_status, text, smallint, text),
  motorflow_private.open_work_order(uuid, uuid, text, text, uuid),
  motorflow_private.update_work_order(uuid, public.order_status, public.order_status, text, smallint, text) to authenticated;
