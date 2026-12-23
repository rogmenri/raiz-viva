import { Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq, gte, inArray, lte, max } from 'drizzle-orm';
import { Database, InjectDb } from '../../database/database.module';
import { careTasks, CareTaskType, trees, users } from '../../database/schema';
import { TreesService } from '../trees/trees.service';
import { HEAT_ALERT_C, WeatherService } from '../weather/weather.service';
import { CalendarQueryDto, CreateCareTaskDto, UpdateCareTaskDto } from './care.dto';
import { planCareTasks } from './schedule';

const today = () => new Date().toISOString().slice(0, 10);
const addDays = (d: string, n: number) =>
  new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

@Injectable()
export class CareService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly trees: TreesService,
    private readonly weather: WeatherService,
  ) {}

  /** Calendario del usuario: tareas de todos sus árboles en un rango de fechas. */
  async calendar(ownerId: string, { from = today(), to }: CalendarQueryDto) {
    const until = to ?? addDays(from, 6);
    return this.db
      .select({
        id: careTasks.id,
        type: careTasks.type,
        dueDate: careTasks.dueDate,
        status: careTasks.status,
        notes: careTasks.notes,
        treeId: trees.id,
        treeNickname: trees.nickname,
      })
      .from(careTasks)
      .innerJoin(trees, eq(careTasks.treeId, trees.id))
      .where(
        and(eq(trees.ownerId, ownerId), gte(careTasks.dueDate, from), lte(careTasks.dueDate, until)),
      )
      .orderBy(asc(careTasks.dueDate));
  }

  async addManual(ownerId: string, treeId: string, dto: CreateCareTaskDto) {
    await this.trees.getOwned(ownerId, treeId);
    const [task] = await this.db
      .insert(careTasks)
      .values({ ...dto, treeId, autoCreated: false })
      .returning();
    return task;
  }

  async updateStatus(ownerId: string, taskId: string, dto: UpdateCareTaskDto) {
    const task = await this.db.query.careTasks.findFirst({
      where: eq(careTasks.id, taskId),
      with: { tree: { columns: { ownerId: true } } },
    });
    if (!task || task.tree.ownerId !== ownerId) throw new NotFoundException('Tarea no encontrada');

    const [updated] = await this.db
      .update(careTasks)
      .set({ ...dto, completedAt: dto.status === 'DONE' ? new Date() : null })
      .where(eq(careTasks.id, taskId))
      .returning();
    await this.trees.refreshHealth(task.treeId);
    return updated;
  }

  /**
   * Genera las tareas automáticas de un árbol para los próximos días
   * según su especie y el clima local. No duplica tareas ya existentes.
   */
  async planTree(treeId: string, horizonDays = 14) {
    const tree = await this.db.query.trees.findFirst({
      where: eq(trees.id, treeId),
      with: { species: true, owner: { columns: { latitude: true, longitude: true } } },
    });
    if (!tree) return 0;

    const from = today();
    const forecast =
      tree.owner.latitude != null && tree.owner.longitude != null
        ? await this.weather.getForecast(tree.owner.latitude, tree.owner.longitude)
        : [];
    const hotWeather = forecast.some((d) => d.maxTempC >= HEAT_ALERT_C);

    // Se continúa desde la última fecha ya programada (hecha o no) de cada cuidado,
    // para que correr el plan cada noche no recorra ni duplique fechas.
    const latest = await this.db
      .select({ type: careTasks.type, last: max(careTasks.dueDate) })
      .from(careTasks)
      .where(eq(careTasks.treeId, treeId))
      .groupBy(careTasks.type);
    const lastDate = Object.fromEntries(
      latest.filter((d) => d.last).map((d) => [d.type, d.last as string]),
    ) as Partial<Record<CareTaskType, string>>;

    const planned = planCareTasks({
      rules: tree.species.careRules,
      from,
      horizonDays,
      lastDate,
      hotWeather,
    });
    if (!planned.length) return 0;

    const existing = await this.db
      .select({ type: careTasks.type, dueDate: careTasks.dueDate })
      .from(careTasks)
      .where(
        and(
          eq(careTasks.treeId, treeId),
          inArray(careTasks.type, [...new Set(planned.map((p) => p.type))]),
          gte(careTasks.dueDate, from),
        ),
      );
    const seen = new Set(existing.map((e) => `${e.type}|${e.dueDate}`));
    const fresh = planned.filter((p) => !seen.has(`${p.type}|${p.dueDate}`));
    if (fresh.length) {
      await this.db.insert(careTasks).values(fresh.map((p) => ({ ...p, treeId })));
    }
    return fresh.length;
  }

  /** Árboles de usuarios con ubicación y sus pendientes de hoy (para avisos). */
  async pendingToday() {
    return this.db
      .select({
        userId: users.id,
        treeId: trees.id,
        treeNickname: trees.nickname,
        type: careTasks.type,
      })
      .from(careTasks)
      .innerJoin(trees, eq(careTasks.treeId, trees.id))
      .innerJoin(users, eq(trees.ownerId, users.id))
      .where(and(eq(careTasks.status, 'PENDING'), eq(careTasks.dueDate, today())));
  }
}
