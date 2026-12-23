import type { CareRules, CareTaskType } from '../../database/schema';

export interface PlannedTask {
  type: CareTaskType;
  dueDate: string; // YYYY-MM-DD
}

export interface PlanInput {
  rules: CareRules;
  /** Primer día del periodo a planear (YYYY-MM-DD). */
  from: string;
  /** Días a planear hacia adelante, incluido `from`. */
  horizonDays: number;
  /** Última fecha programada o hecha de cada cuidado (YYYY-MM-DD). */
  lastDate?: Partial<Record<CareTaskType, string>>;
  /** Hay calor previsto: usa `everyDaysHotSeason` cuando exista. */
  hotWeather?: boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const toTime = (d: string) => Date.parse(`${d}T00:00:00Z`);
const toDate = (t: number) => new Date(t).toISOString().slice(0, 10);

/**
 * Calcula las fechas de cuidado de un árbol a partir de las reglas de su especie.
 * Función pura (sin base de datos) para poder probarla fácilmente.
 */
export function planCareTasks({
  rules,
  from,
  horizonDays,
  lastDate = {},
  hotWeather = false,
}: PlanInput): PlannedTask[] {
  const start = toTime(from);
  const end = start + (horizonDays - 1) * DAY_MS;
  const planned: PlannedTask[] = [];

  for (const [type, rule] of Object.entries(rules) as [CareTaskType, NonNullable<CareRules[CareTaskType]>][]) {
    const every = hotWeather && rule.everyDaysHotSeason ? rule.everyDaysHotSeason : rule.everyDays;
    if (!every || every < 1) continue;

    const last = lastDate[type];
    // Sin historial: toca hoy. Si la última fecha quedó atrás, la siguiente es hoy.
    let next = last ? Math.max(toTime(last) + every * DAY_MS, start) : start;

    for (; next <= end; next += every * DAY_MS) {
      const month = new Date(next).getUTCMonth() + 1;
      if (rule.months && !rule.months.includes(month)) continue;
      planned.push({ type, dueDate: toDate(next) });
    }
  }

  return planned.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}
