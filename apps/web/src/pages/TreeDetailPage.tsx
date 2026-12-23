import { ChevronLeft, ImagePlus, Tag } from 'lucide-react';
import { useEffect, useId } from 'react';
import { Link, useParams } from 'react-router';
import { useTree, useUploadPhoto } from '../api/hooks';
import { TreeIcon } from '../components/TreeIcon';
import { ErrorBox, Fact, HealthBadge, Loading } from '../components/ui';
import { compressImage } from '../lib/image';
import { diagnosisLabel, monthYear, percent, shortDate, TASK_LABEL, todayISO } from '../lib/format';
import { lastTree } from '../lib/lastTree';

export function TreeDetailPage() {
  const { id = '' } = useParams();
  const { data: tree, isPending, error } = useTree(id);
  const upload = useUploadPhoto(id);
  const inputId = useId();

  useEffect(() => lastTree.set(id), [id]);

  if (isPending) return <Loading />;
  if (!tree) return <ErrorBox error={error} />;

  const [cover, ...older] = tree.photos;
  const evolution = [...tree.photos].reverse().slice(-3);
  const latest = tree.diagnoses[0];
  const hasProblem = latest?.status === 'COMPLETED' && latest.label && latest.label !== 'sano';
  const today = todayISO();

  return (
    <div className="-mx-5 -mt-8 flex flex-col">
      <div className="relative flex h-60 items-center justify-center bg-sand">
        {cover ? (
          <img src={cover.url} alt={`Foto de ${tree.nickname}`} className="size-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-2 text-bark">
            <TreeIcon scientificName={tree.species.scientificName} health="CHECK" size={96} />
            <span className="text-[13px] font-medium">Aún no hay fotos</span>
          </div>
        )}
        <Link
          to="/coleccion"
          className="absolute top-5 left-4 flex min-h-11 items-center gap-1 rounded-full bg-white py-2.5 pr-3.5 pl-2.5 text-sm font-medium text-ink no-underline"
        >
          <ChevronLeft className="size-[18px]" aria-hidden="true" />
          Mi colección
        </Link>
      </div>

      <div className="flex flex-col gap-5 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h1 className="m-0 font-display text-[30px] leading-tight font-semibold">{tree.nickname}</h1>
            <p className="m-0 text-sm text-muted">
              {tree.species.commonName}
              {tree.style ? ` · Estilo ${tree.style}` : ''}
              {tree.stage === 'PREBONSAI' ? ' · Prebonsái' : ''}
            </p>
          </div>
          <HealthBadge status={tree.healthStatus} large />
        </div>

        {hasProblem && (
          <Link
            to={`/arboles/${tree.id}/diagnosticos/${latest.id}`}
            className="card flex flex-col gap-1 px-4 py-3.5 text-ink no-underline"
          >
            <span className="text-sm font-semibold text-check-fg">
              {diagnosisLabel(latest.label, latest.pest?.name)}
            </span>
            <span className="text-[13px] text-muted">
              Diagnóstico del {shortDate(latest.createdAt)}, confianza {percent(latest.confidence)}. Toca para ver el tratamiento.
            </span>
          </Link>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <Fact label="Edad estimada" value={tree.estimatedAgeYears != null ? `${tree.estimatedAgeYears} años` : null} />
          <Fact label="Maceta" value={tree.pot} />
          <Fact label="Sustrato" value={tree.substrate} />
          <Fact label="En tu colección" value={`Desde ${monthYear(tree.acquiredAt ?? tree.createdAt)}`} />
        </div>

        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h2 className="h2 m-0">Evolución</h2>
            <label htmlFor={inputId} className="flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-semibold text-moss">
              <ImagePlus className="size-4" aria-hidden="true" />
              {upload.isPending ? 'Subiendo…' : 'Agregar foto'}
            </label>
            <input
              id={inputId}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) upload.mutate(await compressImage(f));
              }}
            />
          </div>
          <ErrorBox error={upload.error} />
          {evolution.length === 0 ? (
            <p className="m-0 text-sm text-muted">Sube una foto de vez en cuando para ver cómo cambia.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {evolution.map((p) => (
                <figure key={p.id} className="m-0 flex flex-col gap-1">
                  <img src={p.url} alt="" className="h-20 w-full rounded-[10px] object-cover" />
                  <figcaption className="text-xs text-muted">{shortDate(p.takenAt)}</figcaption>
                </figure>
              ))}
            </div>
          )}
          {older.length > 2 && <p className="m-0 text-xs text-muted">{tree.photos.length} fotos en total</p>}
        </section>

        <section className="flex flex-col">
          <h2 className="h2 m-0 mb-2">Próximos cuidados</h2>
          {tree.careTasks.length === 0 && <p className="m-0 text-sm text-muted">Nada pendiente por ahora.</p>}
          {tree.careTasks.map((t, i) => (
            <div
              key={t.id}
              className={`flex justify-between py-3 text-sm ${i < tree.careTasks.length - 1 ? 'border-b border-line' : ''}`}
            >
              <span>{TASK_LABEL[t.type]}</span>
              <span className={t.dueDate <= today ? 'font-semibold text-moss' : 'text-muted'}>
                {t.dueDate < today ? 'Atrasado' : t.dueDate === today ? 'Hoy' : shortDate(t.dueDate)}
              </span>
            </div>
          ))}
        </section>

        <div className="grid grid-cols-2 gap-2.5">
          <Link to={`/diagnostico?arbol=${tree.id}`} className="btn-primary no-underline">
            Diagnosticar
          </Link>
          <Link to={`/arboles/${tree.id}/bitacora`} className="btn-secondary no-underline">
            Ver bitácora
          </Link>
        </div>
        <Link
          to={`/arboles/${tree.id}/vender`}
          className="flex min-h-11 items-center justify-center gap-1.5 text-sm font-semibold text-bark"
        >
          <Tag className="size-4" aria-hidden="true" /> Poner a la venta
        </Link>
      </div>
    </div>
  );
}
