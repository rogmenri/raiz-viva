import { MapPin, Snowflake, Sun } from 'lucide-react';
import { useState } from 'react';
import { useCalendar, useSetTaskStatus, useUpdateMe, useWeather } from '../api/hooks';
import type { CalendarTask } from '../api/types';
import { Empty, ErrorBox, Loading, PageTitle } from '../components/ui';
import { addDays, dayOfMonth, shortDate, startOfWeek, TASK_LABEL, todayISO, weekdayShort } from '../lib/format';

export function CalendarPage() {
  const today = todayISO();
  const [selected, setSelected] = useState(today);
  const weekStart = startOfWeek(today);
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const until = addDays(today, 14);

  const tasks = useCalendar(weekStart, until);
  const weather = useWeather();
  const setStatus = useSetTaskStatus();

  const forDay = (tasks.data ?? []).filter((t) => t.dueDate === selected);
  const upcoming = (tasks.data ?? []).filter((t) => t.dueDate > selected && t.status === 'PENDING').slice(0, 6);
  const busy = new Set((tasks.data ?? []).filter((t) => t.status === 'PENDING').map((t) => t.dueDate));
  const monthLabel = new Date().toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });

  return (
    <>
      <PageTitle
        title="Calendario de cuidados"
        subtitle={
          <span className="first-letter:uppercase">
            {monthLabel}
            {weather.data?.city ? ` · ${weather.data.city}` : ''}
          </span>
        }
      />

      <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Días de la semana">
        {week.map((d) => {
          const isSel = d === selected;
          return (
            <button
              key={d}
              type="button"
              aria-pressed={isSel}
              aria-label={shortDate(d)}
              onClick={() => setSelected(d)}
              className={`flex flex-col items-center gap-1 rounded-xl py-2 ${isSel ? 'bg-moss text-white' : 'text-ink'}`}
            >
              <span className={`text-xs ${isSel ? '' : 'text-muted'}`}>{weekdayShort(d)}</span>
              <span className="text-base font-semibold">{dayOfMonth(d)}</span>
              <span
                className={`size-1.5 rounded-full ${busy.has(d) ? (isSel ? 'bg-white' : 'bg-moss') : 'bg-transparent'}`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      <WeatherCard />

      <section className="flex flex-col gap-2.5">
        <h2 className="h2 m-0">{selected === today ? 'Hoy' : shortDate(selected)}</h2>
        {tasks.isPending && <Loading />}
        <ErrorBox error={tasks.error ?? setStatus.error} />
        {tasks.data && forDay.length === 0 && <Empty title="Sin cuidados este día" />}
        {forDay.map((t) => (
          <TaskRow key={t.id} task={t} onToggle={(done) => setStatus.mutate({ id: t.id, status: done ? 'DONE' : 'PENDING' })} />
        ))}
      </section>

      {upcoming.length > 0 && (
        <section className="flex flex-col">
          <h2 className="h2 m-0 mb-1.5">Próximos días</h2>
          {upcoming.map((t, i) => (
            <div
              key={t.id}
              className={`flex gap-3.5 py-3 text-sm ${i < upcoming.length - 1 ? 'border-b border-line' : ''}`}
            >
              <span className="w-20 shrink-0 text-muted">{shortDate(t.dueDate)}</span>
              <span className="flex-1">
                {TASK_LABEL[t.type]} · {t.treeNickname}
              </span>
            </div>
          ))}
        </section>
      )}
    </>
  );
}

function TaskRow({ task, onToggle }: { task: CalendarTask; onToggle: (done: boolean) => void }) {
  const done = task.status === 'DONE';
  return (
    <label className="card flex cursor-pointer items-center gap-3.5 p-3.5">
      <input
        type="checkbox"
        checked={done}
        onChange={(e) => onToggle(e.target.checked)}
        className="m-0 size-[22px] accent-moss"
      />
      <span className="flex flex-1 flex-col gap-0.5">
        <span className={`text-[15px] font-semibold ${done ? 'text-muted line-through' : ''}`}>
          {TASK_LABEL[task.type]}
        </span>
        <span className="text-[13px] text-muted">{task.treeNickname}</span>
      </span>
    </label>
  );
}

/** Alerta de clima; si el usuario no ha dado su ubicación, ofrece activarla. */
function WeatherCard() {
  const weather = useWeather();
  const updateMe = useUpdateMe();

  if (!weather.data) return null;

  if (!weather.data.hasLocation) {
    return (
      <div className="flex items-center gap-3 rounded-[14px] bg-mint px-4 py-3.5">
        <MapPin className="size-5 shrink-0 text-moss" aria-hidden="true" />
        <span className="flex-1 text-[13px] text-[#33403A]">
          Comparte tu ubicación para ajustar los riegos al clima y recibir alertas de calor o helada.
        </span>
        <button
          type="button"
          className="min-h-11 shrink-0 text-sm font-semibold text-moss"
          disabled={updateMe.isPending}
          onClick={() =>
            navigator.geolocation?.getCurrentPosition((pos) =>
              updateMe.mutate({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
            )
          }
        >
          Activar
        </button>
      </div>
    );
  }

  const alert = weather.data.alert;
  if (!alert) return null;
  const heat = alert.kind === 'HEAT';
  const Icon = heat ? Sun : Snowflake;
  return (
    <div className={`flex gap-3 rounded-[14px] px-4 py-3.5 ${heat ? 'bg-attention-bg text-[#5C3A08]' : 'bg-mint text-moss-dark'}`}>
      <Icon className="size-[22px] shrink-0" strokeWidth={1.8} aria-hidden="true" />
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold">
          {heat ? 'Día caluroso' : 'Riesgo de helada'}: {Math.round(alert.tempC)} °C · {shortDate(alert.date)}
        </span>
        <span className="text-[13px]">
          {heat
            ? 'Riega al atardecer y protege del sol directo a las especies delicadas.'
            : 'Protege tus árboles del frío por la noche y evita regar al anochecer.'}
        </span>
      </div>
    </div>
  );
}
