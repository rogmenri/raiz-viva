import { planCareTasks } from './schedule';

describe('planCareTasks', () => {
  it('programa el riego cada N días a partir de hoy si no hay historial', () => {
    const tasks = planCareTasks({
      rules: { WATERING: { everyDays: 3 } },
      from: '2026-11-27',
      horizonDays: 7,
    });
    expect(tasks.map((t) => t.dueDate)).toEqual(['2026-11-27', '2026-11-30', '2026-12-03']);
  });

  it('usa el intervalo de temporada caliente cuando hay calor previsto', () => {
    const tasks = planCareTasks({
      rules: { WATERING: { everyDays: 3, everyDaysHotSeason: 1 } },
      from: '2026-05-10',
      horizonDays: 3,
      hotWeather: true,
    });
    expect(tasks).toHaveLength(3);
  });

  it('continúa desde la última fecha programada del cuidado', () => {
    const tasks = planCareTasks({
      rules: { FERTILIZING: { everyDays: 30 } },
      from: '2026-11-27',
      horizonDays: 14,
      lastDate: { FERTILIZING: '2026-11-03' },
    });
    expect(tasks).toEqual([{ type: 'FERTILIZING', dueDate: '2026-12-03' }]);
  });

  it('marca para hoy un cuidado vencido', () => {
    const tasks = planCareTasks({
      rules: { FERTILIZING: { everyDays: 30 } },
      from: '2026-11-27',
      horizonDays: 1,
      lastDate: { FERTILIZING: '2026-09-01' },
    });
    expect(tasks).toEqual([{ type: 'FERTILIZING', dueDate: '2026-11-27' }]);
  });

  it('respeta los meses permitidos de cada cuidado', () => {
    const tasks = planCareTasks({
      rules: { REPOTTING: { everyDays: 1, months: [2, 3] } },
      from: '2026-11-27',
      horizonDays: 10,
    });
    expect(tasks).toEqual([]);
  });
});
