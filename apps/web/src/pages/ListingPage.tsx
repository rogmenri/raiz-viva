import { useState } from 'react';
import { useParams } from 'react-router';
import { useAddresses, useCreateOrder, useListing, useMe } from '../api/hooks';
import { AddressForm } from '../components/AddressForm';
import { TreeIcon } from '../components/TreeIcon';
import { BackLink, ErrorBox, Fact, HealthBadge, Loading } from '../components/ui';
import { INTERVENTION_LABEL, LISTING_STATUS_LABEL, longDate, money } from '../lib/format';

export function ListingPage() {
  const { id = '' } = useParams();
  const listing = useListing(id);
  const me = useMe();

  if (listing.isPending) return <Loading />;
  if (!listing.data) return <ErrorBox error={listing.error} />;

  const l = listing.data;
  const isMine = me.data?.id === l.sellerId;
  const [cover, ...rest] = l.tree.photos;

  return (
    <>
      <BackLink to="/tienda">Tienda</BackLink>

      {cover ? (
        <img src={cover.url} alt={l.title} className="-mx-5 aspect-[4/3] w-[calc(100%+2.5rem)] max-w-none object-cover" />
      ) : (
        <div className="-mx-5 flex aspect-[4/3] items-center justify-center bg-sage">
          <TreeIcon scientificName={l.tree.species.scientificName} size={120} />
        </div>
      )}
      {rest.length > 0 && (
        <div className="-mt-2 flex gap-2 overflow-x-auto">
          {rest.slice(0, 6).map((p) => (
            <img key={p.id} src={p.url} alt="" className="size-16 shrink-0 rounded-lg object-cover" />
          ))}
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <h1 className="m-0 font-display text-[26px] leading-tight font-semibold">{l.title}</h1>
        <p className="m-0 text-sm text-muted">
          {l.tree.species.commonName} · {l.tree.species.scientificName}
        </p>
        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="font-display text-2xl font-semibold">{money(l.priceCents, l.currency)}</span>
          <HealthBadge status={l.tree.healthStatus} large />
        </div>
        <p className="m-0 text-xs text-muted">+ envío, se calcula al comprar</p>
      </div>

      <p className="m-0 text-[15px] leading-relaxed whitespace-pre-line">{l.description}</p>

      <div className="grid grid-cols-2 gap-2.5">
        <Fact label="Edad estimada" value={l.tree.estimatedAgeYears != null ? `${l.tree.estimatedAgeYears} años` : null} />
        <Fact label="Estilo" value={l.tree.style} />
        <Fact label="Maceta" value={l.tree.pot} />
        <Fact label="Vende" value={`${l.seller.name}${l.seller.city ? `, ${l.seller.city}` : ''}`} />
      </div>

      <section className="flex flex-col">
        <h2 className="h2 m-0 mb-1">Historial de cuidados</h2>
        <p className="m-0 mb-2 text-[13px] text-muted">Al comprarlo, recibes la bitácora completa.</p>
        {l.tree.interventions.length === 0 && <p className="m-0 text-sm text-muted">Sin registros todavía.</p>}
        {l.tree.interventions.slice(0, 6).map((e, i, arr) => (
          <div key={e.id} className={`flex gap-3.5 py-2.5 text-sm ${i < arr.length - 1 ? 'border-b border-line' : ''}`}>
            <span className="w-24 shrink-0 text-muted">{longDate(e.performedAt)}</span>
            <span className="flex-1">
              <span className="font-semibold">{INTERVENTION_LABEL[e.type]}:</span> {e.title}
            </span>
          </div>
        ))}
      </section>

      {l.status !== 'ACTIVE' ? (
        <p className="m-0 rounded-xl bg-attention-bg px-4 py-3 text-sm text-attention-fg">
          Este árbol está {LISTING_STATUS_LABEL[l.status].toLowerCase()}.
        </p>
      ) : isMine ? (
        <p className="m-0 rounded-xl bg-mint px-4 py-3 text-sm text-moss-dark">Es tu publicación.</p>
      ) : (
        <BuyBox listingId={l.id} />
      )}
    </>
  );
}

/** Elige la dirección y manda al pago. */
function BuyBox({ listingId }: { listingId: string }) {
  const addresses = useAddresses();
  const order = useCreateOrder();
  const [addressId, setAddressId] = useState<string | null>(null);

  if (addresses.isPending) return <Loading />;
  const list = addresses.data ?? [];
  const selected = addressId ?? list.find((a) => a.isDefault)?.id ?? list[0]?.id;

  if (list.length === 0) {
    return (
      <section className="card flex flex-col gap-3 p-4">
        <h2 className="h2 m-0">¿A dónde lo enviamos?</h2>
        <AddressForm onSaved={(a) => setAddressId(a.id)} submitLabel="Guardar dirección" />
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="h2 m-0">Enviar a</h2>
      {list.map((a) => (
        <label key={a.id} className="card flex cursor-pointer items-start gap-3 p-3.5 has-checked:border-moss">
          <input
            type="radio"
            name="address"
            checked={a.id === selected}
            onChange={() => setAddressId(a.id)}
            className="mt-1 accent-moss"
          />
          <span className="flex flex-col text-sm">
            <span className="font-semibold">{a.fullName}</span>
            <span className="text-muted">
              {a.street}
              {a.district ? `, ${a.district}` : ''}, {a.city}, {a.state} {a.postalCode}
            </span>
          </span>
        </label>
      ))}
      <ErrorBox error={order.error} />
      <button
        type="button"
        className="btn-primary min-h-[52px] text-base"
        disabled={!selected || order.isPending}
        onClick={() =>
          selected &&
          order.mutate(
            { listingId, shippingAddressId: selected },
            { onSuccess: (res) => window.location.assign(res.checkoutUrl) },
          )
        }
      >
        {order.isPending ? 'Preparando el pago…' : 'Comprar'}
      </button>
      <p className="m-0 text-center text-xs text-muted">Pagas de forma segura con Mercado Pago.</p>
    </section>
  );
}
