# Progreso de MotorFlow

## Integración remota

- Respaldo lógico verificado antes de eliminar las tablas y cuentas de la aplicación anterior. Se conservó el proyecto Supabase y sus esquemas administrados.
- Esquema de MotorFlow instalado en `bpdyegwtnzcuufotbylv`. Las migraciones locales tienen su registro correspondiente en el proyecto y los tipos se generaron a partir del esquema remoto.
- Seed alojado en Supabase con propietarios, vehículos, mecánicos, servicios, órdenes, citas, proveedores, repuestos, presupuestos, comprobantes y pagos ficticios.
- Auth con registro público desactivado, páginas de acceso y recuperación, sesiones SSR, cierre de sesión, roles y pantalla de administración de perfiles.

## Flujos de aplicación

- Dashboard derivado de registros de Supabase, con filtros de período, gráficas, alertas y consulta lateral.
- Catálogos de propietarios, vehículos, mecánicos, servicios, repuestos y proveedores con búsqueda, paginación, consulta, edición y archivo según el rol. Historial de kilometraje, órdenes, asignaciones y movimientos.
- Órdenes con tabla y tablero, alta, diagnóstico, registro de estado, servicio y repuesto. Consumo y movimientos de stock transaccionales.
- Agenda con registro, edición, revisión de solapamiento y conversión idempotente a orden.
- Presupuestos emitidos desde la orden, decisión y vista imprimible. Emisión de comprobantes internos y registro de pagos parciales o completos. Reporte financiero por período y CSV.
- Configuración de datos del taller e impuesto, y consulta de notificaciones del usuario.

## Pendientes

- Verificación de entrega del correo de recuperación con una cuenta operativa y vista de calendario para la agenda.
- Configuración dinámica de moneda y zona horaria en toda la aplicación, personalización de logotipo y plantillas, y expansión del catálogo de reportes.
- Ampliar la orden con evidencias propias y reasignación posterior al ingreso. Añadir edición de borradores de presupuesto y parametrización de descuentos por línea desde la interfaz.
- El asesor de seguridad de Supabase señaló que la protección contra contraseñas filtradas está desactivada.
