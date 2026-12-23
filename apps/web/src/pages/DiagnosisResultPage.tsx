import { Link, useParams } from 'react-router';
import { useDiagnosis, useTree } from '../api/hooks';
import { BackLink, ErrorBox, Loading } from '../components/ui';
import { diagnosisLabel, percent, shortDate } from '../lib/format';

/** Por debajo de esta confianza se sugiere consultar a un experto (igual que en la API). */
const LOW_CONFIDENCE = 0.5;

export function DiagnosisResultPage() {
  const { treeId = '', id = '' } = useParams();
  const dx = useDiagnosis(treeId, id);
  const tree = useTree(treeId);

  if (dx.isPending) return <Loading label="Cargando resultado…" />;
  if (!dx.data) return <ErrorBox error={dx.error} />;

  const d = dx.data;
  const healthy = d.label === 'sano';
  const confidence = d.confidence ?? 0;
  const level = confidence >= 0.75 ? 'Alta' : confidence >= LOW_CONFIDENCE ? 'Media' : 'Baja';
  const barColor = healthy ? 'bg-healthy' : confidence >= LOW_CONFIDENCE ? 'bg-attention' : 'bg-check';
  const alt = d.alternatives?.[0];
  const steps = d.pest?.treatment.split(/(?<=\.)\s+/).filter(Boolean) ?? [];

  return (
    <>
      <BackLink to={`/diagnostico?arbol=${treeId}`}>Nueva foto</BackLink>

      <div className="flex items-center gap-3.5">
        {d.photo ? (
          <img src={d.photo.url} alt="Foto analizada" className="size-[88px] shrink-0 rounded-[14px] object-cover" />
        ) : (
          <div className="size-[88px] shrink-0 rounded-[14px] bg-sand" />
        )}
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold tracking-[0.05em] text-bark uppercase">Resultado preliminar</span>
          <h1 className="m-0 font-display text-[26px] leading-tight font-semibold">
            {diagnosisLabel(d.label, d.pest?.name)}
          </h1>
          <span className="text-[13px] text-muted">
            {tree.data ? `${tree.data.nickname} · ${tree.data.species.commonName} · ` : ''}
            {shortDate(d.createdAt)}
          </span>
        </div>
      </div>

      <div className="card flex flex-col gap-2 px-4 py-3.5">
        <div className="flex justify-between text-sm font-semibold">
          <span>Confianza</span>
          <span>
            {level} · {percent(d.confidence)}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded bg-[#EFE9DD]">
          <div className={`h-2 ${barColor}`} style={{ width: `${Math.round(confidence * 100)}%` }} />
        </div>
        {alt && (
          <span className="text-xs text-muted">
            Otra posibilidad: {diagnosisLabel(alt.label).replace('Posible ', '')} ({percent(alt.confidence)})
          </span>
        )}
      </div>

      {d.pest && (
        <>
          <section className="flex flex-col gap-1.5">
            <h2 className="h2 m-0">Síntomas</h2>
            <p className="m-0 text-sm text-[#33403A]">{d.pest.symptoms}</p>
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="h2 m-0">Tratamiento recomendado</h2>
            <ol className="m-0 flex flex-col gap-1.5 pl-5 text-sm text-[#33403A]">
              {steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </section>
        </>
      )}
      {healthy && (
        <p className="m-0 text-sm text-[#33403A]">
          No encontramos señales de plagas ni enfermedades. Sigue con sus cuidados habituales.
        </p>
      )}

      <p className="m-0 rounded-xl bg-mint px-3.5 py-3 text-[13px] text-[#33403A]">
        Es una orientación, no un diagnóstico definitivo. Si no mejora, consulta a un experto.
      </p>

      <div className="flex flex-col gap-2.5">
        <Link to={`/arboles/${treeId}/bitacora`} className="btn-primary min-h-[52px] text-base no-underline">
          Ver en la bitácora
        </Link>
        {!healthy && confidence < LOW_CONFIDENCE ? (
          <button type="button" className="btn-secondary" disabled title="Disponible en la fase 2">
            Consultar a un experto · Próximamente
          </button>
        ) : (
          <Link to={`/arboles/${treeId}`} className="btn-secondary no-underline">
            Volver a la ficha
          </Link>
        )}
      </div>
    </>
  );
}
