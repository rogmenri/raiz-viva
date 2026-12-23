import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { useCreateTree, useSpecies } from '../api/hooks';
import { BackLink, ErrorBox, PageTitle } from '../components/ui';

const schema = z.object({
  nickname: z.string().min(1, 'Ponle un nombre'),
  speciesId: z.string().min(1, 'Elige la especie'),
  stage: z.enum(['BONSAI', 'PREBONSAI']),
  style: z.string().optional(),
  estimatedAgeYears: z.string().optional(),
  pot: z.string().optional(),
  substrate: z.string().optional(),
});
type Values = z.infer<typeof schema>;

export function NewTreePage() {
  const navigate = useNavigate();
  const species = useSpecies();
  const create = useCreateTree();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { stage: 'BONSAI' } });

  const onSubmit = handleSubmit((v) =>
    create.mutate(
      {
        nickname: v.nickname,
        speciesId: v.speciesId,
        stage: v.stage,
        style: v.style || undefined,
        estimatedAgeYears: v.estimatedAgeYears ? Number(v.estimatedAgeYears) : undefined,
        pot: v.pot || undefined,
        substrate: v.substrate || undefined,
      },
      { onSuccess: (tree) => navigate(`/arboles/${tree.id}`, { replace: true }) },
    ),
  );

  return (
    <>
      <BackLink to="/coleccion">Mi colección</BackLink>
      <PageTitle title="Agregar árbol" subtitle="Armaremos su calendario de cuidados según la especie." />

      <form className="flex flex-col gap-4" onSubmit={onSubmit}>
        <div>
          <label className="label" htmlFor="nickname">
            Nombre
          </label>
          <input id="nickname" className="field" placeholder="Momiji" {...register('nickname')} />
          {errors.nickname && <p className="mt-1 mb-0 text-xs text-check-fg">{errors.nickname.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="speciesId">
            Especie
          </label>
          <select id="speciesId" className="field" {...register('speciesId')}>
            <option value="">Elige una especie</option>
            {species.data?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.commonName} · {s.scientificName}
              </option>
            ))}
          </select>
          {errors.speciesId && <p className="mt-1 mb-0 text-xs text-check-fg">{errors.speciesId.message}</p>}
        </div>
        <fieldset className="m-0 border-0 p-0">
          <legend className="label">Etapa</legend>
          <div className="grid grid-cols-2 gap-2">
            {(['BONSAI', 'PREBONSAI'] as const).map((s) => (
              <label
                key={s}
                className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-line-strong bg-white text-sm font-medium has-checked:border-moss has-checked:bg-moss has-checked:text-white"
              >
                <input type="radio" value={s} className="sr-only" {...register('stage')} />
                {s === 'BONSAI' ? 'Bonsái' : 'Prebonsái'}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="style">
              Estilo
            </label>
            <input id="style" className="field" placeholder="Moyogi" {...register('style')} />
          </div>
          <div>
            <label className="label" htmlFor="age">
              Edad (años)
            </label>
            <input id="age" type="number" min={0} inputMode="numeric" className="field" {...register('estimatedAgeYears')} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="pot">
              Maceta
            </label>
            <input id="pot" className="field" placeholder="Cerámica, 20 cm" {...register('pot')} />
          </div>
          <div>
            <label className="label" htmlFor="substrate">
              Sustrato
            </label>
            <input id="substrate" className="field" placeholder="Akadama + pómez" {...register('substrate')} />
          </div>
        </div>
        <ErrorBox error={create.error} />
        <button type="submit" className="btn-primary" disabled={create.isPending}>
          {create.isPending ? 'Guardando…' : 'Agregar a mi colección'}
        </button>
      </form>
    </>
  );
}
