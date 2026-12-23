import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useAddIntervention, useInterventions, useTree, useTrees } from '../api/hooks';
import type { InterventionType } from '../api/types';
import { BackLink, Chip, Empty, ErrorBox, HealthBadge, Loading } from '../components/ui';
import { INTERVENTION_LABEL } from '../lib/format';
import { lastTree } from '../lib/lastTree';

const FILTERS: { value?: InterventionType; label: string }[] = [
  { label: 'Todas' },
  { value: 'DIAGNOSIS', label: 'Diagnósticos' },
  { value: 'FERTILIZING', label: 'Abonado' },
  { value: 'PRUNING', label: 'Poda' },
  { value: 'REPOTTING', label: 'Trasplante' },
  { value: 'TREATMENT', label: 'Tratamiento' },
];

/** Pestaña "Bitácora": abre la del último árbol visto (o el primero). */
export function LogbookTabPage() {
  const trees = useTrees();
  if (trees.isPending) return <Loading />;
  const list = trees.data ?? [];
  if (list.length === 0) {
    return (
      <Empty title="La bitácora aparece cuando agregas un árbol">
        <Link to="/arboles/nuevo" className="font-semibold text-moss">
          Agregar árbol
        </Link>
      </Empty>
    );
  }
  const remembered = lastTree.get();
  const id = list.some((t) => t.id === remembered) ? remembered : list[0].id;
  return <Navigate to={`/arboles/${id}/bitacora`} replace />;
}

export function LogbookPage() {
  const { id = '' } = useParams();
  const tree = useTree(id);
  const trees = useTrees();
  const [filter, setFilter] = useState<InterventionType | undefined>();
  const entries = useInterventions(id, filter);
  const [adding, setAdding] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <BackLink to={`/arboles/${id}`}>Ficha de {tree.data?.nickname ?? 'tu árbol'}</BackLink>

      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="h1 m-0">Bitácora</h1>
          <p className="m-0 text-sm text-muted">
            {tree.data ? `${tree.data.nickname} · ${tree.data.species.commonName}` : ' '}
          </p>
        </div>
        {tree.data && <HealthBadge status={tree.data.healthStatus} large />}
      </div>

      {(trees.data?.length ?? 0) > 1 && (
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted">Árbol</span>
          <select
            className="field py-2"
            value={id}
            onChange={(e) => {
              lastTree.set(e.target.value);
              navigate(`/arboles/${e.target.value}/bitacora`);
            }}
          >
            {trees.data?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nickname}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-0.5" role="group" aria-label="Filtrar por tipo">
        {FILTERS.map((f) => (
          <Chip key={f.label} selected={filter === f.value} onClick={() => setFilter(f.value)}>
            {f.label}
          </Chip>
        ))}
      </div>

      {entries.isPending && <Loading />}
      <ErrorBox error={entries.error} />
      {entries.data?.length === 0 && <Empty title="Sin registros de este tipo todavía" />}

      <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
        {entries.data?.map((e) => {
          const date = new Date(e.performedAt);
          return (
            <li key={e.id} className="card flex gap-3.5 p-3.5">
              <div className="flex w-16 shrink-0 flex-col gap-0.5">
                <span className="font-display text-lg font-semibold">{date.getDate()}</span>
                <span className="text-xs text-muted">
                  {date.toLocaleDateString('es-MX', { month: 'short', year: 'numeric' }).replace('.', '').replace(' de ', ' ')}
                </span>
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-xs font-semibold tracking-[0.04em] text-bark uppercase">
                  {INTERVENTION_LABEL[e.type]}
                </span>
                <span className="text-[15px] font-semibold">{e.title}</span>
                {(e.notes || e.products) && (
                  <span className="text-[13px] text-muted">{[e.products, e.notes].filter(Boolean).join(' · ')}</span>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {adding ? (
        <NewEntryForm treeId={id} onDone={() => setAdding(false)} />
      ) : (
        <button type="button" className="btn-primary min-h-[52px] text-base" onClick={() => setAdding(true)}>
          Registrar intervención
        </button>
      )}
    </>
  );
}

function NewEntryForm({ treeId, onDone }: { treeId: string; onDone: () => void }) {
  const add = useAddIntervention(treeId);
  const [type, setType] = useState<InterventionType>('PRUNING');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');

  return (
    <form
      className="card flex flex-col gap-3 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate({ type, title, notes: notes || undefined }, { onSuccess: onDone });
      }}
    >
      <h2 className="h2 m-0">Nueva intervención</h2>
      <div>
        <label className="label" htmlFor="entry-type">
          Tipo
        </label>
        <select id="entry-type" className="field" value={type} onChange={(e) => setType(e.target.value as InterventionType)}>
          {(Object.keys(INTERVENTION_LABEL) as InterventionType[])
            .filter((t) => t !== 'DIAGNOSIS')
            .map((t) => (
              <option key={t} value={t}>
                {INTERVENTION_LABEL[t]}
              </option>
            ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="entry-title">
          ¿Qué hiciste?
        </label>
        <input
          id="entry-title"
          className="field"
          required
          placeholder="Poda de mantenimiento"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <div>
        <label className="label" htmlFor="entry-notes">
          Notas <span className="font-normal text-muted">(opcional)</span>
        </label>
        <textarea
          id="entry-notes"
          className="field min-h-20"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
      <ErrorBox error={add.error} />
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" className="btn-secondary" onClick={onDone}>
          Cancelar
        </button>
        <button type="submit" className="btn-primary" disabled={add.isPending || !title.trim()}>
          Guardar
        </button>
      </div>
    </form>
  );
}
