# Arquitectura y convenciones

- `src/app/(workspace)` contiene rutas protegidas y el layout persistente. Las páginas de acceso están fuera de ese grupo.
- `src/lib/supabase` conserva la configuración, el cliente SSR, la verificación de identidad y los tipos generados. El proxy refresca cookies. Cada acción valida la sesión y usa el cliente limitado por RLS.
- `src/components` contiene la navegación y el panel lateral reutilizables. `src/app/globals.css` centraliza los tokens visuales de MotorFlow. Solo el tema se guarda en localStorage.
- `src/modules/directory` define campos, validaciones y consultas de los catálogos. El estado de búsqueda, filtros y paginación se representa en la URL.
- `src/modules/dashboard` obtiene cargas, ingresos, costos, citas y alertas desde registros reales. La métrica de costos contabiliza repuestos consumidos a costo histórico.
- `src/modules/orders` maneja el ingreso y seguimiento de órdenes. `src/modules/operations` integra citas, documentos, pagos, inventario y configuración.
- Conserva textos de la interfaz en español y reutiliza el layout, los paneles y los estados visuales. Valida móvil y escritorio con Playwright. Declara los cambios de esquema en una migración nueva y regenera los tipos antes de publicar cambios de contrato.
- Las mutaciones críticas corren en funciones PostgreSQL con validación de rol, restricciones y bloqueos. Las funciones públicas son envoltorios invocadores. Las implementaciones privilegiadas viven en un esquema privado y verifican el perfil activo.
