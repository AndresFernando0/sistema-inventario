# Base de datos

El proyecto autorizado es `bpdyegwtnzcuufotbylv`. El reinicio se hizo después de verificar un respaldo lógico de 3 tablas, 20 registros, 2 usuarios y 2 identidades. Storage estaba vacío. El respaldo en `backups/` contiene datos de la aplicación anterior y datos de Auth. Trátalo como confidencial. El archivo SHA-256 junto al CSV permite comprobar su integridad.

## Modelo

- `profiles` referencia `auth.users`. El perfil activo y su rol se consultan en la base en cada acción privilegiada. Los perfiles no otorgan acceso por el solo hecho de existir en Auth.
- `customers → vehicles → work_orders` conserva el historial real de mantenimiento. El kilometraje del vehículo genera registros históricos y las fotos se guardan en el bucket privado `vehicle-photos`.
- Las asignaciones de mecánicos enlazan el catálogo con las órdenes. Las órdenes registran diagnósticos, progreso y cambios de estado. Una cita puede convertirse en una sola orden.
- Servicios y repuestos se incorporan a la orden con precio histórico. Los presupuestos y comprobantes conservan los conceptos emitidos. Las líneas calculan descuentos, impuestos y totales con tipos numéricos.
- El inventario registra movimientos con costo histórico. La confirmación de consumo descuenta existencias una sola vez. Pagos y comprobantes se bloquean de forma transaccional antes de modificar saldos.
- `audit_logs` registra las mutaciones principales. `workshop_settings` conserva los datos del taller. El dashboard se construye sobre consultas invocadoras protegidas por RLS.

## Roles

| Rol           | Alcance                                                                                                                                |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Administrador | Gestiona usuarios, catálogos, inventario y configuración. También realiza operaciones de recepción.                                    |
| Recepcionista | Gestiona propietarios, vehículos, órdenes, citas, presupuestos y pagos. Consulta catálogos.                                            |
| Mecánico      | Consulta sus órdenes y citas asignadas, vehículos vinculados y servicios activos. Actualiza diagnóstico, avance y estados autorizados. |

El registro público está desactivado. Recovery usa el callback autorizado de Next.js local. El proveedor de correo y la entrega real del enlace deben verificarse con una dirección operativa del taller.

## Migraciones

Antes de aplicar cambios, comprueba el historial con `npx.cmd supabase migration list --remote=bpdyegwtnzcuufotbylv` y revisa el plan con `npx.cmd supabase db push --remote=bpdyegwtnzcuufotbylv --skip-vault --dry-run`. Conserva los archivos aplicados. Ejecuta `npm.cmd run test:db` para validar el esquema y las reglas en PostgreSQL embebido y `npm.cmd run test:remote` para probar Auth y RLS en el proyecto indicado.
