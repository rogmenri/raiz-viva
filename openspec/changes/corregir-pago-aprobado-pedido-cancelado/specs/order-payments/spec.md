# Spec Delta

## Purpose

Define cómo los avisos de la pasarela de pago cambian el pago, el pedido y la publicación, para que ningún cobro quede sin una compra o un reembolso.

## ADDED Requirements

### Requirement: Recuperar la compra si el árbol sigue disponible
Al recibir la aprobación del pago de un pedido cancelado cuya publicación está activa, el sistema SHALL marcar el pago como aprobado, el pedido como pagado y la publicación como vendida, como una sola operación.

#### Scenario: Aprobación tardía con el árbol disponible
- **GIVEN** un pedido cancelado por un pago rechazado y su publicación activa
- **WHEN** llega la aprobación del pago de ese pedido
- **THEN** el pago queda aprobado, el pedido pagado y la publicación vendida

#### Scenario: El vendedor cambió el precio
- **GIVEN** un pedido cancelado cuya publicación sigue activa con un precio distinto
- **WHEN** llega la aprobación del pago de ese pedido
- **THEN** la compra se recupera con los montos originales del pedido

### Requirement: Reembolsar si el árbol ya no está disponible
Al recibir la aprobación del pago de un pedido cancelado cuya publicación no está activa, el sistema SHALL reembolsar el total de ese pago, mantener el pedido cancelado y dejar intacta la publicación.

#### Scenario: Otra persona ya apartó o compró el árbol
- **GIVEN** un pedido cancelado cuya publicación está apartada o vendida en otro pedido
- **WHEN** llega la aprobación del pago del pedido cancelado
- **THEN** el pago queda reembolsado y el pedido sigue cancelado
- **AND** la publicación y el otro pedido no cambian

#### Scenario: El vendedor retiró la publicación
- **GIVEN** un pedido cancelado cuya publicación fue cancelada
- **WHEN** llega la aprobación del pago de ese pedido
- **THEN** el pago queda reembolsado y la publicación sigue cancelada

### Requirement: Un solo comprador por publicación
El sistema MUST asignar la publicación a un solo pedido cuando una aprobación tardía coincide con una compra nueva.

#### Scenario: Aprobación tardía y compra simultáneas
- **GIVEN** un pedido cancelado y su publicación activa
- **WHEN** llegan al mismo tiempo la aprobación tardía y la compra de otra persona
- **THEN** solo uno de los dos pedidos obtiene la publicación
- **AND** si la obtiene la compra nueva, el pago tardío se reembolsa

### Requirement: Avisos repetidos sin efectos duplicados
El sistema MUST producir como máximo una venta o un reembolso por cada pago, aunque sus avisos se repitan o lleguen al mismo tiempo.

#### Scenario: Aprobación repetida tras recuperar la compra
- **GIVEN** un pedido recuperado y pagado
- **WHEN** se repite la aprobación del mismo pago
- **THEN** los estados no cambian y no se envían avisos nuevos

#### Scenario: Aviso atrasado tras el reembolso
- **GIVEN** un pago ya reembolsado de un pedido cancelado
- **WHEN** llega otro aviso de aprobación, rechazo o pendiente del mismo pago
- **THEN** el pago sigue reembolsado y no se solicita otro reembolso

### Requirement: Reintentar reembolsos fallidos
Si la pasarela no confirma el reembolso, el sistema SHALL responder el aviso con un error y conservar el pago como aprobado, y MUST NOT marcarlo como reembolsado.

#### Scenario: La pasarela falla y después responde
- **GIVEN** un reembolso que la pasarela no confirmó
- **WHEN** la pasarela repite el aviso de aprobación y acepta el reembolso
- **THEN** el pago queda reembolsado una sola vez

#### Scenario: El árbol vuelve a la venta con un reembolso pendiente
- **GIVEN** un reembolso que la pasarela no confirmó y una publicación que volvió a estar activa
- **WHEN** la pasarela repite el aviso de aprobación del mismo pago
- **THEN** el pago se reembolsa y el pedido sigue cancelado

### Requirement: Avisar el resultado a los usuarios
El sistema SHALL avisar al vendedor y al comprador cuando se recupere la compra, y al comprador cuando se reembolse el pago.

#### Scenario: Compra recuperada
- **WHEN** una aprobación tardía recupera la compra
- **THEN** el vendedor recibe el aviso de venta y el comprador la confirmación de su compra

#### Scenario: Pago reembolsado
- **WHEN** se confirma el reembolso de una aprobación tardía
- **THEN** el comprador recibe un aviso de que el árbol ya no estaba disponible y su dinero fue reembolsado
