insert into public.workshop_settings(name, tax_rate) values ('Taller Central', 15);

insert into public.customers (full_name, document, phone, email, address) values
  ('María López','DEMO-001','+504 3100-2481','maria@example.test','Tegucigalpa'),
  ('Carlos Méndez','DEMO-002','+504 3100-7302','carlos@example.test','Comayagüela'),
  ('Ana Martínez','DEMO-003','+504 3100-5190','ana@example.test','Tegucigalpa'),
  ('Jorge Castillo','DEMO-004','+504 3100-4076','jorge@example.test','Valle de Ángeles'),
  ('Lucía Reyes','DEMO-005','+504 3100-3214','lucia@example.test','Santa Lucía');

insert into public.vehicles (customer_id, plate, make, model, model_year, color, vehicle_type, fuel, transmission, mileage)
select c.id, v.plate, v.make, v.model, v.year, v.color, v.kind, 'Gasolina', 'Automática', v.mileage
from (values ('DEMO-001','HAA2481','Toyota','Corolla',2019,'Plata','Sedán',62810),
  ('DEMO-002','HBB7302','Honda','Civic',2021,'Blanco','Sedán',42700),
  ('DEMO-003','HAC5190','Hyundai','Tucson',2020,'Gris','SUV',52820),
  ('DEMO-004','HBE4076','Ford','Ranger',2022,'Azul','Pickup',45921),
  ('DEMO-005','HAD3214','Kia','Sportage',2021,'Negro','SUV',39802)
) as v(document,plate,make,model,year,color,kind,mileage)
join public.customers c using (document);

insert into public.mechanics (full_name, document, phone, email, specialty, hired_on, available) values
  ('Diego Ramos','MEC-001','+504 3100-0001','diego@example.test','Frenos y suspensión', current_date - 540, false),
  ('Luis Flores','MEC-002','+504 3100-0002','luis@example.test','Diagnóstico eléctrico', current_date - 400, true),
  ('Elena Cruz','MEC-003','+504 3100-0003','elena@example.test','Mantenimiento preventivo', current_date - 330, true);

insert into public.services(name,category,description,base_price,duration_minutes) values
  ('Cambio de frenos','Frenos','Inspección, sustitución de pastillas y prueba.',2750,90),
  ('Diagnóstico electrónico','Diagnóstico','Revisión con escáner y lectura de códigos.',950,45),
  ('Mantenimiento preventivo','Mantenimiento','Revisión de fluidos, filtros y puntos de seguridad.',1480,75),
  ('Revisión de suspensión','Suspensión','Inspección de componentes y holguras.',1100,60),
  ('Cambio de aceite','Mantenimiento','Reemplazo de aceite y filtro.',890,30);

insert into public.work_orders(vehicle_id, intake_mileage, reason, received_at, completed_at, status, progress)
select v.id, v.mileage, x.reason, now() - make_interval(days => x.days),
  case when x.status in ('done','ready') then now() - make_interval(days => greatest(0, x.days - 2)) end,
  x.status::public.order_status, x.progress
from (values
  ('HAA2481','Cambio de frenos',1,'repair',65),
  ('HBB7302','Diagnóstico electrónico',2,'diagnosis',25),
  ('HAC5190','Mantenimiento preventivo',3,'ready',100),
  ('HBE4076','Revisión de suspensión',4,'approval',40),
  ('HAD3214','Cambio de aceite',5,'done',100),
  ('HAD3214','Mantenimiento preventivo',12,'done',100),
  ('HAC5190','Cambio de aceite',18,'done',100),
  ('HAA2481','Mantenimiento preventivo',30,'done',100),
  ('HBE4076','Cambio de aceite',42,'done',100)
) as x(plate,reason,days,status,progress) join public.vehicles v using (plate);

insert into public.work_order_services(order_id,service_id,description,quantity,unit_price)
select w.id, s.id, s.name, 1, s.base_price from public.work_orders w join public.services s on w.reason = s.name;
insert into public.work_order_mechanics(order_id,mechanic_id)
select w.id, m.id from public.work_orders w join public.mechanics m
on m.document = case w.reason when 'Cambio de frenos' then 'MEC-001' when 'Diagnóstico electrónico' then 'MEC-002' else 'MEC-003' end;

insert into public.appointments(vehicle_id, service_id, mechanic_id, starts_at, duration_minutes, status)
select v.id, s.id, m.id, (date_trunc('day', now() at time zone 'America/Tegucigalpa') + make_interval(days => x.days,hours => x.hour)) at time zone 'America/Tegucigalpa', s.duration_minutes, x.status
from (values ('HAD3214','Cambio de aceite','MEC-003',1,9,'confirmed'),
  ('HBB7302','Diagnóstico electrónico','MEC-002',1,11,'scheduled'),
  ('HAA2481','Mantenimiento preventivo','MEC-001',2,14,'confirmed')) as x(plate,service,mechanic,days,hour,status)
join public.vehicles v using (plate) join public.services s on s.name = x.service
join public.mechanics m on m.document = x.mechanic;

insert into public.suppliers (name,tax_id,contact) values ('Distribuciones del Valle','DEMO-RTN-01','Gabriela Soto');
insert into public.parts(supplier_id,sku,name,category,unit_cost,sale_price,stock,minimum_stock)
select id,'REP-021','Filtro de aceite','Filtros',180,250,2,5 from public.suppliers where tax_id='DEMO-RTN-01'
union all select id,'REP-096','Pastillas de freno','Frenos',980,1450,3,6 from public.suppliers where tax_id='DEMO-RTN-01';

insert into public.work_order_parts(order_id,part_id,description,quantity,unit_price)
select w.id,p.id,p.name,1,p.sale_price from public.work_orders w cross join public.parts p
where w.status = 'done' and p.sku = 'REP-021';
insert into public.inventory_movements(id,part_id,kind,quantity_delta,unit_cost,created_at)
select gen_random_uuid(),p.id,'entry',p.stock + (select count(*) from public.work_order_parts l where l.part_id=p.id)::integer,p.unit_cost,now()-interval '60 days' from public.parts p;
insert into public.inventory_movements(id,part_id,order_part_id,kind,quantity_delta,unit_cost,created_at)
select gen_random_uuid(),p.id,l.id,'consumption',-l.quantity,p.unit_cost,w.completed_at
from public.work_order_parts l join public.parts p on p.id=l.part_id join public.work_orders w on w.id=l.order_id;

insert into public.estimates(order_id,status) select id,'pending' from public.work_orders where status = 'approval';
insert into public.estimate_items(estimate_id,description,quantity,unit_price)
select e.id,l.description,l.quantity,l.unit_price from public.estimates e join public.work_order_services l on e.order_id=l.order_id;

insert into public.invoices(order_id,issued_at,status,total)
select w.id,w.completed_at,
  case w.status when 'ready' then 'partial'::public.invoice_status else 'paid'::public.invoice_status end,l.unit_price*l.quantity
from public.work_orders w join public.work_order_services l on l.order_id=w.id where w.status in ('done','ready');
insert into public.invoice_items(invoice_id,description,quantity,unit_price)
select i.id,l.description,l.quantity,l.unit_price from public.invoices i join public.work_order_services l on i.order_id=l.order_id;
insert into public.payments(id,invoice_id,amount,method,paid_at)
select gen_random_uuid(),id,case status when 'partial' then round(total/2,2) else total end,'cash',issued_at from public.invoices;
