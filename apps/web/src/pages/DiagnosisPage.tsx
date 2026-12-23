import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useDiagnose, useTrees } from '../api/hooks';
import { PhotoPicker } from '../components/PhotoPicker';
import { Chip, Empty, ErrorBox, Loading, PageTitle } from '../components/ui';
import { lastTree } from '../lib/lastTree';

export function DiagnosisPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const trees = useTrees();
  const diagnose = useDiagnose();
  const [picked, setPicked] = useState<string | null>(params.get('arbol') ?? lastTree.get());
  const [file, setFile] = useState<File | null>(null);

  const treeId = trees.data?.some((t) => t.id === picked) ? picked : (trees.data?.[0]?.id ?? null);

  const submit = () => {
    if (!treeId || !file) return;
    diagnose.mutate(
      { treeId, file },
      { onSuccess: (d) => navigate(`/arboles/${treeId}/diagnosticos/${d.id}`) },
    );
  };

  return (
    <>
      <PageTitle title="Diagnóstico por foto" subtitle="Detecta plagas y enfermedades a tiempo." />

      {trees.isPending && <Loading />}
      {trees.data?.length === 0 && (
        <Empty title="Primero agrega un árbol">
          <Link to="/arboles/nuevo" className="font-semibold text-moss">
            Agregar árbol
          </Link>
        </Empty>
      )}

      {!!trees.data?.length && (
        <>
          <section className="flex flex-col gap-2.5">
            <h2 className="m-0 text-sm font-semibold">1. Elige el árbol</h2>
            <div className="flex flex-wrap gap-2">
              {trees.data.map((t) => (
                <Chip key={t.id} selected={t.id === treeId} onClick={() => setPicked(t.id)}>
                  {t.nickname}
                </Chip>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-2.5">
            <h2 className="m-0 text-sm font-semibold">2. Toma o sube una foto</h2>
            <PhotoPicker onChange={setFile} />
          </section>

          <div className="flex flex-col gap-2 rounded-[14px] bg-mint p-4">
            <span className="text-sm font-semibold text-moss">Para un mejor resultado</span>
            <span className="text-[13px] text-[#33403A]">Usa luz natural, sin flash.</span>
            <span className="text-[13px] text-[#33403A]">Acércate a la zona afectada y enfoca bien.</span>
            <span className="text-[13px] text-[#33403A]">Incluye alguna hoja sana para comparar.</span>
          </div>

          <ErrorBox error={diagnose.error} />
          <button
            type="button"
            className="btn-primary min-h-[52px] text-base"
            disabled={!file || !treeId || diagnose.isPending}
            onClick={submit}
          >
            {diagnose.isPending ? 'Analizando…' : 'Analizar foto'}
          </button>
        </>
      )}
    </>
  );
}
