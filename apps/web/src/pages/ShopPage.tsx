import { Link } from 'react-router';
import { useListings } from '../api/hooks';
import { TreeIcon } from '../components/TreeIcon';
import { BackLink, Empty, ErrorBox, HealthBadge, Loading, PageTitle } from '../components/ui';
import { money } from '../lib/format';

export function ShopPage() {
  const listings = useListings();

  return (
    <>
      <BackLink to="/coleccion">Mi colección</BackLink>
      <PageTitle title="Tienda" subtitle="Bonsáis y prebonsáis con su historial de cuidados." />

      {listings.isPending && <Loading />}
      <ErrorBox error={listings.error} />
      {listings.data?.length === 0 && <Empty title="Aún no hay árboles a la venta" />}

      <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0">
        {listings.data?.map((l) => (
          <li key={l.id}>
            <Link to={`/tienda/${l.id}`} className="card flex h-full flex-col overflow-hidden text-ink no-underline">
              {l.tree.photos[0] ? (
                <img src={l.tree.photos[0].url} alt="" className="aspect-square w-full object-cover" />
              ) : (
                <div className="flex aspect-square items-center justify-center bg-sage">
                  <TreeIcon scientificName={l.tree.species.scientificName} size={80} />
                </div>
              )}
              <div className="flex flex-1 flex-col gap-1.5 p-3">
                <span className="line-clamp-2 text-sm font-semibold">{l.title}</span>
                <span className="text-xs text-muted">
                  {l.tree.species.commonName}
                  {l.seller.city ? ` · ${l.seller.city}` : ''}
                </span>
                <span className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 pt-1">
                  <span className="font-display text-base font-semibold">{money(l.priceCents, l.currency)}</span>
                  <HealthBadge status={l.tree.healthStatus} />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
