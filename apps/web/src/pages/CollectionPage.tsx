import { ChevronRight, Droplet, LogOut, Package, Plus, Store } from 'lucide-react';
import { Link } from 'react-router';
import { useCalendar, useTrees, useWeather } from '../api/hooks';
import { useSession } from '../auth/session';
import { TreeIcon } from '../components/TreeIcon';
import { Empty, ErrorBox, HealthBadge, Loading } from '../components/ui';
import { TASK_LABEL, todayISO } from '../lib/format';

export function CollectionPage() {
  const today = todayISO();
  const trees = useTrees();
  const tasks = useCalendar(today, today);
  const weather = useWeather();
  const { logout } = useSession();

  const pendingToday = (tasks.data ?? []).filter((t) => t.status === 'PENDING');
  const todayForecast = weather.data?.days.find((d) => d.date === today);

  return (
    <>
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="m-0 text-[13px] font-semibold tracking-[0.06em] text-bark uppercase">Raíz Viva</p>
          <h1 className="m-0 font-display text-[30px] leading-tight font-semibold">Mi colección</h1>
          {trees.data && (
            <p className="m-0 text-sm text-muted">
              {trees.data.length} {trees.data.length === 1 ? 'árbol' : 'árboles'} · {pendingToday.length}{' '}
              {pendingToday.length === 1 ? 'tarea' : 'tareas'} para hoy
            </p>
          )}
        </div>
        <Link
          to="/arboles/nuevo"
          aria-label="Agregar árbol"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-moss text-white"
        >
          <Plus className="size-[22px]" strokeWidth={2} aria-hidden="true" />
        </Link>
      </header>

      <nav aria-label="Atajos" className="flex flex-wrap gap-2">
        <Link to="/tienda" className="btn-secondary min-h-11 flex-1 px-3 text-sm no-underline">
          <Store className="size-4" aria-hidden="true" /> Tienda
        </Link>
        <Link to="/pedidos" className="btn-secondary min-h-11 flex-1 px-3 text-sm no-underline">
          <Package className="size-4" aria-hidden="true" /> Mis pedidos
        </Link>
        <button type="button" onClick={logout} aria-label="Salir" className="btn-secondary min-h-11 px-3">
          <LogOut className="size-4" aria-hidden="true" />
        </button>
      </nav>

      {pendingToday.length > 0 && (
        <Link
          to="/calendario"
          className="flex items-center gap-3.5 rounded-2xl bg-moss p-4 text-white no-underline"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-moss-soft">
            <Droplet className="size-[22px]" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="text-[15px] font-semibold">
              Hoy: {summarize(pendingToday.map((t) => `${TASK_LABEL[t.type].toLowerCase()} ${t.treeNickname}`))}
            </span>
            {todayForecast && (
              <span className="text-[13px] text-[#D5E0D8]">
                {Math.round(todayForecast.maxTempC)} °C previstos
                {todayForecast.maxTempC >= 30 ? ' · riega por la tarde' : ''}
              </span>
            )}
          </span>
          <ChevronRight className="size-5" aria-hidden="true" />
        </Link>
      )}

      <div className="flex items-baseline justify-between">
        <h2 className="h2 m-0 text-[19px]">Tus árboles</h2>
        <span className="text-[13px] text-muted">Ordenados por salud</span>
      </div>

      {trees.isPending && <Loading />}
      <ErrorBox error={trees.error} />
      {trees.data?.length === 0 && (
        <Empty title="Aún no tienes árboles">
          <Link to="/arboles/nuevo" className="font-semibold text-moss">
            Agrega tu primer bonsái o prebonsái
          </Link>
        </Empty>
      )}

      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {trees.data?.map((tree) => (
          <li key={tree.id}>
            <Link
              to={`/arboles/${tree.id}`}
              className="card flex items-center gap-3.5 p-3.5 text-ink no-underline"
            >
              <TreeIcon scientificName={tree.species.scientificName} health={tree.healthStatus} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-base font-semibold">{tree.nickname}</span>
                <span className="truncate text-[13px] text-muted">
                  {tree.species.commonName} · {tree.species.scientificName}
                </span>
              </span>
              <HealthBadge status={tree.healthStatus} />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** "regar Momiji y Tomoe", "regar Momiji, abonar Kiko y 2 más" */
function summarize(items: string[]) {
  if (items.length <= 2) return items.join(' y ');
  return `${items.slice(0, 2).join(', ')} y ${items.length - 2} más`;
}
