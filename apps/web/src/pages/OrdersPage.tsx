import { Truck } from 'lucide-react';
import { Link } from 'react-router';
import { useMe, useOrders, useShipOrder } from '../api/hooks';
import type { Order } from '../api/types';
import { BackLink, Empty, ErrorBox, Loading, PageTitle } from '../components/ui';
import { longDate, money, ORDER_STATUS_LABEL } from '../lib/format';

const STATUS_STYLE: Record<Order['status'], string> = {
  PENDING_PAYMENT: 'bg-attention-bg text-attention-fg',
  PAID: 'bg-attention-bg text-attention-fg',
  SHIPPED: 'bg-mint text-moss-dark',
  DELIVERED: 'bg-healthy-bg text-healthy-fg',
  CANCELLED: 'bg-[#EFE9DD] text-muted',
  REFUNDED: 'bg-[#EFE9DD] text-muted',
};

export function OrdersPage() {
  const me = useMe();
  const orders = useOrders();

  return (
    <>
      <BackLink to="/coleccion">Mi colección</BackLink>
      <PageTitle title="Mis pedidos" subtitle="Tus compras y tus ventas." />

      {orders.isPending && <Loading />}
      <ErrorBox error={orders.error} />
      {orders.data?.length === 0 && (
        <Empty title="Aún no tienes pedidos">
          <Link to="/tienda" className="font-semibold text-moss">
            Ir a la tienda
          </Link>
        </Empty>
      )}

      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {orders.data?.map((o) => (
          <li key={o.id}>
            <OrderCard order={o} isSeller={o.sellerId === me.data?.id} />
          </li>
        ))}
      </ul>
    </>
  );
}

function OrderCard({ order: o, isSeller }: { order: Order; isSeller: boolean }) {
  const ship = useShipOrder();

  return (
    <article className="card flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-semibold tracking-[0.04em] text-bark uppercase">
            {isSeller ? 'Venta' : 'Compra'} · {longDate(o.createdAt)}
          </span>
          <span className="font-semibold">{o.listing.title}</span>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[o.status]}`}>
          {ORDER_STATUS_LABEL[o.status]}
        </span>
      </div>

      <div className="flex justify-between text-sm text-muted">
        <span>
          {money(o.itemCents)} + envío {money(o.shippingCents)}
        </span>
        <span className="font-semibold text-ink">{money(o.totalCents)}</span>
      </div>

      {o.shipment?.trackingNumber && (
        <p className="m-0 flex items-center gap-2 text-sm">
          <Truck className="size-4 text-moss" aria-hidden="true" />
          {o.shipment.carrier} · Guía <strong>{o.shipment.trackingNumber}</strong>
        </p>
      )}

      {!isSeller && o.status === 'PENDING_PAYMENT' && o.payment?.checkoutUrl && (
        <a href={o.payment.checkoutUrl} className="btn-primary no-underline">
          Pagar
        </a>
      )}
      {!isSeller && o.status === 'DELIVERED' && (
        <Link to={`/arboles/${o.listing.treeId}`} className="btn-secondary no-underline">
          Ver en mi colección
        </Link>
      )}
      {isSeller && o.status === 'PAID' && (
        <>
          <ErrorBox error={ship.error} />
          <button type="button" className="btn-primary" disabled={ship.isPending} onClick={() => ship.mutate(o.id)}>
            {ship.isPending ? 'Generando guía…' : 'Generar guía de envío'}
          </button>
        </>
      )}
      {isSeller && o.shipment?.labelUrl && o.status === 'SHIPPED' && (
        <a href={o.shipment.labelUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-moss">
          Descargar guía
        </a>
      )}
    </article>
  );
}
