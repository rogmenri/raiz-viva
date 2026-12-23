import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Database, InjectDb } from '../../database/database.module';
import { trees } from '../../database/schema';
import { NotificationsService } from '../notifications/notifications.service';
import { TreesService } from '../trees/trees.service';
import { CareService } from './care.service';

const TASK_LABELS: Record<string, string> = {
  WATERING: 'regar',
  FERTILIZING: 'abonar',
  PRUNING: 'podar',
  PINCHING: 'pinzar',
  WIRING: 'alambrar',
  WIRE_CHECK: 'revisar el alambre de',
  REPOTTING: 'trasplantar',
  DEFOLIATION: 'defoliar',
  ROTATION: 'girar la maceta de',
  TREATMENT: 'aplicar tratamiento a',
};

/** Tareas programadas (hora de Ciudad de México). */
@Injectable()
export class CareScheduler {
  private readonly logger = new Logger(CareScheduler.name);

  constructor(
    @InjectDb() private readonly db: Database,
    private readonly care: CareService,
    private readonly trees: TreesService,
    private readonly notifications: NotificationsService,
  ) {}

  /** 4:00 a. m.: planea cuidados de los próximos 14 días y recalcula la salud. */
  @Cron('0 4 * * *', { timeZone: 'America/Mexico_City' })
  async planAll() {
    const all = await this.db.select({ id: trees.id }).from(trees);
    let created = 0;
    for (const { id } of all) {
      created += await this.care.planTree(id);
      await this.trees.refreshHealth(id);
    }
    this.logger.log(`Calendario actualizado: ${created} tareas nuevas en ${all.length} árboles`);
  }

  /** 8:00 a. m.: avisa a cada usuario lo que toca hoy. */
  @Cron('0 8 * * *', { timeZone: 'America/Mexico_City' })
  async remindToday() {
    const pending = await this.care.pendingToday();
    const byUser = new Map<string, string[]>();
    for (const p of pending) {
      const line = `${TASK_LABELS[p.type] ?? p.type} ${p.treeNickname}`;
      byUser.set(p.userId, [...(byUser.get(p.userId) ?? []), line]);
    }
    await this.notifications.sendMany(
      [...byUser].map(([userId, lines]) => ({
        userId,
        title: 'Cuidados de hoy',
        body: `Hoy toca: ${lines.join(', ')}.`,
        link: '/calendar',
      })),
    );
  }
}
