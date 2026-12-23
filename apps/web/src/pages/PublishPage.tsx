import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router';
import { z } from 'zod';
import { useAddresses, useMyListings, usePublishTree, useTree } from '../api/hooks';
import { AddressForm } from '../components/AddressForm';
import { BackLink, ErrorBox, HealthBadge, Loading, PageTitle } from '../components/ui';
import { LISTING_STATUS_LABEL, money } from '../lib/format';

const schema = z.object({
  title: z.string().min(5, 'Escribe un título más descriptivo').max(120),
  description: z.string().min(20, 'Cuenta un poco más: estado, cuidados, por qué lo vendes').max(4000),
  price: z.string().refine((v) => Number(v) >= 10, 'El precio mínimo es $10'),
});
type Values = z.infer<typeof schema>;

export function PublishPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const tree = useTree(id);
  const addresses = useAddresses();
  const mine = useMyListings();
  const publish = usePublishTree();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  if (tree.isPending || addresses.isPending) return <Loading />;
  if (!tree.data) return <ErrorBox error={tree.error} />;

  const open = mine.data?.find((l) => l.treeId === id && ['DRAFT', 'ACTIVE', 'RESERVED'].includes(l.status));
  const hasOrigin = addresses.data?.some((a) => a.isDefault);

  return (
    <>
      <BackLink to={`/arboles/${id}`}>Ficha de {tree.data.nickname}</BackLink>
      <PageTitle
        title="Poner a la venta"
        subtitle="Tu bitácora se muestra a los compradores: el historial de cuidados da confianza."
      />

      <div className="card flex items-center justify-between gap-3 p-3.5">
        <span className="flex flex-col">
          <span className="font-semibold">{tree.data.nickname}</span>
          <span className="text-[13px] text-muted">{tree.data.species.commonName}</span>
        </span>
        <HealthBadge status={tree.data.healthStatus} />
      </div>

      {open ? (
        <div className="card flex flex-col gap-2 p-4">
          <p className="m-0 text-sm">
            Este árbol ya está publicado: <strong>{LISTING_STATUS_LABEL[open.status]}</strong> por{' '}
            {money(open.priceCents)}.
          </p>
          <Link to={`/tienda/${open.id}`} className="font-semibold text-moss">
            Ver publicación
          </Link>
        </div>
      ) : !hasOrigin ? (
        <section className="flex flex-col gap-3">
          <h2 className="h2 m-0">¿Desde dónde lo enviarás?</h2>
          <p className="m-0 text-sm text-muted">La necesitamos para cotizar el envío y generar la guía.</p>
          <AddressForm onSaved={() => addresses.refetch()} submitLabel="Guardar y continuar" />
        </section>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={handleSubmit((v) =>
            publish.mutate(
              {
                treeId: id,
                title: v.title,
                description: v.description,
                priceCents: Math.round(Number(v.price) * 100),
              },
              { onSuccess: (l) => navigate(`/tienda/${l.id}`) },
            ),
          )}
        >
          <div>
            <label className="label" htmlFor="title">
              Título
            </label>
            <input
              id="title"
              className="field"
              defaultValue={`${tree.data.species.commonName}${tree.data.style ? ` ${tree.data.style}` : ''}${
                tree.data.estimatedAgeYears ? `, ${tree.data.estimatedAgeYears} años` : ''
              }`}
              {...register('title')}
            />
            {errors.title && <p className="mt-1 mb-0 text-xs text-check-fg">{errors.title.message}</p>}
          </div>
          <div>
            <label className="label" htmlFor="description">
              Descripción
            </label>
            <textarea id="description" className="field min-h-28" {...register('description')} />
            {errors.description && <p className="mt-1 mb-0 text-xs text-check-fg">{errors.description.message}</p>}
          </div>
          <div>
            <label className="label" htmlFor="price">
              Precio (MXN)
            </label>
            <input id="price" type="number" min={10} step="1" inputMode="numeric" className="field" placeholder="1500" {...register('price')} />
            {errors.price && <p className="mt-1 mb-0 text-xs text-check-fg">{errors.price.message}</p>}
            <p className="mt-1 mb-0 text-xs text-muted">El envío se cobra aparte al comprador.</p>
          </div>
          <ErrorBox error={publish.error} />
          <button type="submit" className="btn-primary min-h-[52px] text-base" disabled={publish.isPending}>
            {publish.isPending ? 'Publicando…' : 'Publicar en la tienda'}
          </button>
        </form>
      )}
    </>
  );
}
