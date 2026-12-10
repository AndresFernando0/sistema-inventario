grant insert (name,tax_id,contact,phone,email,address,notes), update (name,tax_id,contact,phone,email,address,notes,active)
  on public.suppliers to authenticated;
grant insert (supplier_id,sku,name,description,category,brand,unit_cost,sale_price,minimum_stock,location),
  update (supplier_id,sku,name,description,category,brand,unit_cost,sale_price,minimum_stock,location,active)
  on public.parts to authenticated;
grant update (name,address,phone,email,tax_rate) on public.workshop_settings to authenticated;

create policy suppliers_admin_insert on public.suppliers for insert to authenticated
with check ((select motorflow_private.staff_role()) = 'admin');
create policy suppliers_admin_update on public.suppliers for update to authenticated
using ((select motorflow_private.staff_role()) = 'admin')
with check ((select motorflow_private.staff_role()) = 'admin');
create policy parts_admin_insert on public.parts for insert to authenticated
with check ((select motorflow_private.staff_role()) = 'admin' and stock = 0);
create policy parts_admin_update on public.parts for update to authenticated
using ((select motorflow_private.staff_role()) = 'admin')
with check ((select motorflow_private.staff_role()) = 'admin');
create policy workshop_admin_update on public.workshop_settings for update to authenticated
using ((select motorflow_private.staff_role()) = 'admin')
with check ((select motorflow_private.staff_role()) = 'admin');

alter table public.parts add constraint parts_sku_format check (sku ~ '^[A-Z0-9][A-Z0-9._-]{1,39}$');
alter table public.parts add constraint parts_label_length check (length(btrim(name)) between 2 and 120 and length(btrim(category)) between 2 and 100);
alter table public.workshop_settings add constraint workshop_name_length check (length(btrim(name)) between 2 and 120);
create index parts_name_idx on public.parts (name,id);
create index suppliers_name_idx on public.suppliers (name,id);
create index notifications_unread_idx on public.notifications (user_id,created_at desc) where read_at is null;

create function motorflow_private.require_approved_estimate() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'approved' and old.status is distinct from new.status and not exists(
    select 1 from public.estimates where order_id=new.id and status='approved'
  ) then raise check_violation using message = 'Aprueba el presupuesto antes de autorizar la reparación'; end if;
  return new;
end $$;
revoke execute on function motorflow_private.require_approved_estimate() from public;
create trigger work_order_requires_estimate before update of status on public.work_orders
for each row execute function motorflow_private.require_approved_estimate();

create function motorflow_private.add_order_part(target_order uuid,target_part uuid,units integer)
returns uuid language plpgsql security definer set search_path = '' as $$
declare entry public.work_orders; selected public.parts; line_id uuid;
begin
  if motorflow_private.staff_role() is distinct from 'admin' then raise insufficient_privilege; end if;
  select * into strict entry from public.work_orders where id=target_order for update;
  if entry.status not in ('received','diagnosis','approval') or units not between 1 and 100 then raise check_violation; end if;
  if exists(select 1 from public.estimates where order_id=target_order and status in ('pending','approved')) then raise check_violation; end if;
  select * into strict selected from public.parts where id=target_part and active for share;
  insert into public.work_order_parts(order_id,part_id,description,quantity,unit_price)
    values(target_order,target_part,selected.name,units,selected.sale_price) returning id into line_id;
  return line_id;
end $$;
create function public.add_order_part(target_order uuid,target_part uuid,units integer)
returns uuid language sql set search_path = '' as $$
  select motorflow_private.add_order_part(target_order,target_part,units)
$$;

create function motorflow_private.consume_order_part(target_line uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare selected public.work_order_parts; current_status public.order_status;
begin
  if motorflow_private.staff_role() is distinct from 'admin' then raise insufficient_privilege; end if;
  select * into strict selected from public.work_order_parts where id=target_line;
  select status into strict current_status from public.work_orders where id=selected.order_id for update;
  if exists(select 1 from public.inventory_movements where order_part_id=target_line) then return target_line; end if;
  if current_status <> 'repair' then raise check_violation using message = 'La orden debe estar en reparación'; end if;
  return motorflow_private.move_inventory(target_line,selected.part_id,'consumption',-selected.quantity,target_line,null);
end $$;
create function public.consume_order_part(target_line uuid)
returns uuid language sql set search_path = '' as $$
  select motorflow_private.consume_order_part(target_line)
$$;

revoke execute on function public.add_order_part(uuid,uuid,integer), public.consume_order_part(uuid) from public, anon;
revoke execute on function motorflow_private.add_order_part(uuid,uuid,integer), motorflow_private.consume_order_part(uuid) from public;
grant execute on function public.add_order_part(uuid,uuid,integer), public.consume_order_part(uuid),
  motorflow_private.add_order_part(uuid,uuid,integer), motorflow_private.consume_order_part(uuid) to authenticated;
