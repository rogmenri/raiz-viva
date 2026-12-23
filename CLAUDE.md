# Raíz Viva · Backend

Seguimiento de salud y venta de bonsáis. Dos servicios: `apps/api` (NestJS 11, Drizzle, PostgreSQL) y `services/diagnosis` (FastAPI). Módulos, rutas, flujo de venta y arranque local: ver `README.md`.

## Comandos (desde la raíz)

```bash
npm --prefix apps/api ci
npm --prefix apps/api run typecheck      # incluye los .spec.ts; `build` no
npm --prefix apps/api test
npm --prefix apps/api test -- schedule   # un solo archivo
npm --prefix apps/api run build
npm --prefix apps/api run db:generate    # tras cambiar src/database/schema
npm --prefix apps/api run db:check       # coherencia de las migraciones

cd services/diagnosis && .venv/Scripts/python -m pytest   # Windows; en Linux/macOS: .venv/bin/python
```

Antes de dar por terminado un cambio: `typecheck`, `test` y `build` en la API; `pytest` en diagnóstico. No hay linter: imita el estilo del archivo vecino. Las pruebas no necesitan base de datos ni Docker, así que tampoco cubren consultas ni endpoints: si un cambio los toca, dilo o pruébalo con la API levantada.

## Convenciones

- Comentarios, mensajes de error, documentación y nombres de pruebas en español; identificadores en inglés.
- La lógica de negocio con reglas va en funciones puras con su `.spec.ts` al lado (`care/schedule.ts`, `trees/health.ts`, `marketplace/order-status.ts`); el servicio solo consulta y guarda.
- Los DTO van en `*.dto.ts` y los controladores en `*.controller.ts`: el plugin de Swagger depende de esos sufijos y publica sus comentarios `/** */` en `/api/docs`.
- El `ValidationPipe` global rechaza campos sin decorador de class-validator.
- Variable de entorno nueva: agrégala a `src/config/env.validation.ts` y a `.env.example`.

## Reglas que no se ven a simple vista

- **Acceso:** toda ruta exige JWT salvo `@Public()`. Los recursos de un usuario se obtienen con `getOwned(...)`, que responde 404 (no 403) si son de otro. `InterventionsService.record`, `CareService.planTree` y `TreesService.refreshHealth` no revisan al dueño: hazlo antes de llamarlos desde una ruta.
- **Usuarios:** nunca devuelvas un `User` completo; usa `toPublicUser` o `columns` para no exponer `passwordHash`.
- **Dinero:** enteros en centavos (`*Cents`). Solo se convierte al hablar con un proveedor externo.
- **Pedidos:** cambia el estado con `canTransition` + `applyOrderStatus`, que también sincroniza la publicación. Apartar una publicación debe seguir siendo un `UPDATE ... WHERE status = 'ACTIVE'` atómico.
- **Webhooks de pago:** pueden llegar repetidos o en desorden; deben ser idempotentes.
- **Pagos y envíos:** un proveedor nuevo implementa `PaymentProvider` o `ShippingProvider` y se registra en `marketplace.module.ts`. No quites el bloqueo de `PAYMENT_PROVIDER=fake` en producción.
- **Etiquetas de diagnóstico:** `LABELS` en `services/diagnosis/app/model.py`, `pests.slug` en `src/database/seed.ts` y `HEALTHY_LABEL` en `trees/health.ts` deben coincidir. El límite de 10 MB por foto también está en ambos servicios.
- **Fechas de cuidados:** cadenas `YYYY-MM-DD`, no `Date`. Las tareas programadas usan `America/Mexico_City`.

## Base de datos

- El esquema en `src/database/schema` es la fuente de verdad. Genera la migración con `db:generate`, revisa el SQL e inclúyela en el mismo commit; el CI falla si falta.
- Tablas y tipos viven en el esquema `raizviva` de PostgreSQL: decláralos con `raizviva.table` y `raizviva.enum` (`schema/pg-schema.ts`), no con `pgTable` ni `pgEnum`, que usan `public`.
- No edites ni borres migraciones ya integradas en `main`: crea otra.
- `casing: 'snake_case'` debe estar en `drizzle.config.ts`, `database.module.ts` y `seed.ts`: las columnas se declaran en camelCase sin nombre explícito.
- `db:migrate` y `db:seed` actúan sobre el `DATABASE_URL` del `.env`: confirma que es local antes de ejecutarlos.
