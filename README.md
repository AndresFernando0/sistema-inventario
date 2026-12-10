# MotorFlow

Proyecto universitario para gestionar un taller mecanico desde la recepcion del vehiculo hasta la entrega y el cobro.

**Tecnologias** · Next.js, TypeScript, Supabase y Vercel.

## Modulos

- **Recepcion** · Propietarios, vehiculos y citas.
- **Taller** · Ordenes de trabajo, diagnosticos, mecanicos y servicios.
- **Administracion** · Cotizaciones, inventario, facturacion, pagos, reportes y permisos.

## Uso

Abre [MotorFlow](https://motorflow-sigma.vercel.app/ingresar) e inicia sesion con una cuenta autorizada. El menu muestra los modulos disponibles para tu rol.

Para ejecutarlo en local, usa Node.js 20.9 o posterior. Copia `.env.example` a `.env.local` y completa las variables de Supabase.

```bash
npm ci
npm run dev -- --port 3100
```

Abre `http://localhost:3100`. Las migraciones estan en `supabase/migrations`. Consulta la [guia de base de datos](docs/base-de-datos.md) para preparar un entorno nuevo.
