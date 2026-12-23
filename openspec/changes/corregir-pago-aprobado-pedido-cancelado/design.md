# Design

## Context

Ver el motivo en `proposal.md`. `applyPaymentUpdate` guarda primero el estado del pago y después cambia el pedido si `canTransition` lo permite; `CANCELLED` no admite salidas. `applyOrderStatus` actualiza pedido y publicación en dos consultas, sin transacción ni condición de estado. `PaymentProvider` solo sabe abrir cobros e interpretar avisos.

Cada pedido tiene una sola fila de pago, cuyo `providerRef` cambia con cada aviso. En Mercado Pago, un segundo intento con otra tarjeta puede ser un pago distinto para el mismo pedido.

## Goals / Non-Goals

**Goals:**
- Decidir con reglas puras y probar la concurrencia contra PostgreSQL.
- No mantener abierta una transacción mientras se llama a la pasarela.

**Non-Goals:**
- Una tabla con el historial de pagos o una cola de reintentos propia.
- Resolver dos pagos aprobados distintos para un pedido que ya estaba pagado.

## Decisions

**1. La decisión va en una función pura.** Un archivo `payment-update.ts` recibe el estado del pedido, el pago guardado y el aviso, y devuelve la acción: aplicar el flujo normal, intentar recuperar o ignorar. Sigue el patrón de `order-status.ts` y se prueba sin base de datos. Alternativa: más condiciones dentro del servicio, difíciles de probar.

**2. Se permite `CANCELLED -> PAID`, solo al recuperar.** Se agrega a `canTransition` y a su diagrama. El flujo normal no debe usarla sin apartar antes la publicación.

**3. Cada aviso se procesa en una transacción que bloquea el pedido.** `SELECT ... FOR UPDATE` sobre el pedido hace que sus avisos se atiendan uno por uno. Para recuperar, `UPDATE listings ... WHERE status = 'ACTIVE'` aparta la publicación; si afecta una fila, el pago pasa a `APPROVED`, el pedido a `PAID` y la publicación a `SOLD`. `applyOrderStatus` acepta la transacción. Así compite de forma segura con `create`, que usa el mismo apartado atómico. Alternativa: revertir y volver a evaluar si el estado cambió, con más casos que probar.

**4. El reembolso ocurre fuera de la transacción.** Se guarda el pago como `APPROVED` con su `providerRef`, se llama a la pasarela y, al confirmar, se marca `REFUNDED`. Un pedido `CANCELLED` con pago `APPROVED` significa reembolso pendiente: ya no se intenta recuperar la compra, aunque el árbol vuelva a la venta, porque la pasarela pudo haber devuelto el dinero. Alternativa: un estado nuevo, que exigiría una migración sin aportar más en este caso.

**5. `PaymentProvider` gana `refund(providerRef)`.** Reembolsa el total y lanza un error si no se confirma. Un pago ya reembolsado cuenta como éxito. En Mercado Pago se envía una clave de idempotencia derivada del pago, igual en cada reintento; si la respuesta no confirma el reembolso, se consulta el estado real del pago. La pasarela falsa siempre confirma.

**6. `REFUNDED` es final para el mismo `providerRef`.** Un aviso con otra referencia es otro cobro y se evalúa de nuevo. La pasarela falsa usa una referencia por pedido, así que simula un solo pago.

**7. Los reintentos los hace la pasarela.** Si falla el reembolso, el webhook responde con error y se registra en el log con el id del pedido.

## Risks / Trade-offs

- [La pasarela deja de reintentar y queda un reembolso pendiente] → El log registra cada fallo y el caso se puede consultar por pedido `CANCELLED` con pago `APPROVED`. Una tarea programada puede agregarse después.
- [Dos avisos simultáneos piden el reembolso] → La clave de idempotencia evita duplicarlo.
- [El vendedor recibe un precio anterior si lo había subido] → Se respeta lo que el comprador aceptó y pagó.
- [E-06 sigue abierto] → El proveedor consulta el pago a Mercado Pago en lugar de confiar en el aviso; validar la firma sigue siendo requisito para producción.

## Migration Plan

Se despliega como un cambio normal de la API, sin migración. Para revertir basta volver a la versión anterior; antes hay que revisar si quedan reembolsos pendientes.
