<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## MotorFlow

- Mantén en src/components el layout y los componentes compartidos y en src/modules la lógica y las vistas de cada funcionalidad.
- Conserva los tokens de color, tipografía y espaciado de src/app/globals.css. Valida escritorio y móvil al modificar el layout.
- Ejecuta Next.js y Git en local. Usa exclusivamente el proyecto Supabase autorizado de MotorFlow: bpdyegwtnzcuufotbylv.
- Protege las acciones con Auth y RLS. Conserva las credenciales en archivos locales ignorados por Git y aplica cada cambio de esquema con una migración nueva. El seed ficticio pertenece a PostgreSQL.
- Verifica npm run lint, npm run typecheck, npm run build, npm run test:db y Playwright antes de cerrar cambios. Las pruebas remotas deben usar solo datos de prueba identificables y restaurar asociaciones temporales.
