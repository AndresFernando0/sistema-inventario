create function public.search_workspace(term text, result_limit integer default 8)
returns table (id uuid, kind text, label text, detail text)
language sql stable security invoker set search_path = ''
as $$
  with input as (
    select lower(translate(left(trim(coalesce(term, '')), 75),
      'áéíóúüÁÉÍÓÚÜ', 'aeiouuAEIOUU')) as needle
  ), available as (
    select v.id, 'vehiculo'::text as kind, v.make || ' ' || v.model as label, v.plate as detail,
      v.plate || ' ' || v.make || ' ' || v.model as searchable
      from public.vehicles v where v.active
    union all
    select c.id, 'propietario', c.full_name, '', concat_ws(' ', c.full_name, c.document, c.phone, c.email)
      from public.customers c where c.active
    union all
    select o.id, 'orden', 'OT-' || o.order_number, v.make || ' ' || v.model,
      concat_ws(' ', 'OT-' || o.order_number, v.plate, v.make || ' ' || v.model)
      from public.work_orders o join public.vehicles v on v.id = o.vehicle_id
  ), candidates as (
    select a.*, i.needle,
      lower(translate(a.searchable, 'áéíóúüÁÉÍÓÚÜ', 'aeiouuAEIOUU')) as normalized,
      lower(translate(a.label, 'áéíóúüÁÉÍÓÚÜ', 'aeiouuAEIOUU')) as normalized_label
    from available a cross join input i
    where length(i.needle) >= 2 or i.needle ~ '^[0-9]$'
  )
  select c.id, c.kind, c.label, c.detail
    from candidates c
    where (length(c.needle) >= 2 and strpos(c.normalized, c.needle) > 0)
       or (c.kind = 'orden' and c.normalized_label = 'ot-' || c.needle)
       or (c.kind = 'vehiculo' and regexp_replace(lower(c.detail), '[[:space:]-]+', '', 'g') =
           regexp_replace(c.needle, '[[:space:]-]+', '', 'g'))
    order by case when c.normalized_label in (c.needle, 'ot-' || c.needle) or lower(c.detail) = c.needle then 0
                  when starts_with(c.normalized_label, c.needle) then 1 else 2 end,
      case c.kind when 'vehiculo' then 0 when 'propietario' then 1 else 2 end, c.label, c.id
    limit least(greatest(coalesce(result_limit, 8), 1), 30);
$$;
revoke execute on function public.search_workspace(text, integer) from public, anon;
grant execute on function public.search_workspace(text, integer) to authenticated;
