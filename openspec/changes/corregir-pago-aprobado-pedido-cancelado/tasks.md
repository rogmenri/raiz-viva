# Tasks

## 1. Reglas de pago

- [x] 1.1 Permitir `CANCELLED -> PAID` en `order-status.ts`, actualizar su diagrama y comprobarlo en `order-status.spec.ts`
- [x] 1.2 Crear la función pura de decisión en `payment-update.ts` y verificar con `payment-update.spec.ts` el flujo normal, la recuperación, los avisos repetidos, el reembolso final y otra referencia de pago

## 2. Reembolsos en las pasarelas

- [x] 2.1 Agregar `refund` a `PaymentProvider` y a la pasarela falsa, y verificar con typecheck y una prueba unitaria
- [x] 2.2 Consultar la documentación oficial e implementar `refund` en Mercado Pago; verificar con `fetch` simulado la ruta, la clave de idempotencia, el pago ya reembolsado y el error

## 3. Servicio de pedidos

- [x] 3.1 Hacer que `applyOrderStatus` acepte una transacción y verificar que la venta normal sigue funcionando con la prueba de punta a punta local
- [x] 3.2 Recuperar la compra en una transacción con apartado atómico y verificar que quedan pago aprobado, pedido pagado y publicación vendida
- [x] 3.3 Reembolsar cuando la publicación no está activa y verificar los casos de apartada, vendida y cancelada, sin cambios en el otro pedido
- [x] 3.4 Responder con error si falla el reembolso y verificar con una pasarela simulada que el reintento lo completa una sola vez
- [x] 3.5 Enviar los avisos al vendedor y al comprador, y verificar que un webhook repetido no los duplica

## 4. Verificación de integración

- [x] 4.1 Con la API y PostgreSQL locales, lanzar a la vez la aprobación tardía y otra compra, y verificar en varias repeticiones que solo un pedido obtiene el árbol
- [x] 4.2 Ejecutar `typecheck`, `test` y `build` de la API y verificar que terminan sin errores
- [x] 4.3 Marcar E-01 como resuelto en `docs/errores-pendientes.md` y verificar que describe la solución aplicada

## Workflow follow-up

- Abrir el PR de `feature/solution-error-E-01` después de integrar `chore/configuracion-proyecto`.
- Archivar el cambio cuando el PR esté aprobado.
