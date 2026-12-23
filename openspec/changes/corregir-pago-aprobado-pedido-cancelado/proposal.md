# Proposal

## Why

Cuando un pago se rechaza, el pedido se cancela y el árbol vuelve a la venta. Si después llega una aprobación para ese pedido, el cobro queda registrado, pero el pedido sigue cancelado y nadie recibe aviso: el comprador pagó y no tiene ni árbol ni reembolso (E-01). Debe resolverse antes de cobrar con Mercado Pago.

## What Changes

- Un pago aprobado de un pedido cancelado recupera la compra si la publicación sigue disponible: el pedido queda pagado y la publicación vendida.
- Si la publicación ya no está disponible, se reembolsa el total y el pedido sigue cancelado.
- El pedido recuperado conserva los montos originales, aunque el vendedor haya cambiado el precio.
- Los avisos repetidos no duplican ventas ni reembolsos, y un reembolso fallido se puede reintentar.
- Se avisa al vendedor y al comprador cuando se recupera la compra, y al comprador cuando se reembolsa.
- Las pasarelas de pago deben poder reembolsar.

Fuera de alcance: el desorden general de avisos en otros estados (E-02), la cancelación simultánea de publicaciones (E-03), la firma del webhook (E-06) y permitir que el comprador reintente el pago sin cancelar el pedido.

## Capabilities

### New Capabilities

- `order-payments`: cómo afectan los avisos de la pasarela al pago, al pedido y a la publicación, incluidos los reembolsos.

### Modified Capabilities

Ninguna.

## Impact

- **Código:** módulo `apps/api/src/modules/marketplace`: servicio de pedidos, reglas de transición y contrato de pasarelas con sus dos implementaciones.
- **API:** no cambian rutas ni formatos. `POST /api/webhooks/payments` responde con error si no se pudo reembolsar, para que la pasarela reintente.
- **Base de datos:** sin migraciones; los estados necesarios ya existen.
- **Sistemas externos:** se usa el servicio de reembolsos de Mercado Pago.
