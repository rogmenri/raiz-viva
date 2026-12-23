import { Injectable } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
import { Database, InjectDb } from '../../database/database.module';
import { interventions } from '../../database/schema';
import { TreesService } from '../trees/trees.service';
import { CreateInterventionDto, ListInterventionsQueryDto } from './interventions.dto';

/** Bitácora de salud: historial de todo lo que se le ha hecho a un árbol. */
@Injectable()
export class InterventionsService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly trees: TreesService,
  ) {}

  async list(ownerId: string, treeId: string, { type }: ListInterventionsQueryDto) {
    await this.trees.getOwned(ownerId, treeId);
    return this.db.query.interventions.findMany({
      where: and(
        eq(interventions.treeId, treeId),
        type ? eq(interventions.type, type) : undefined,
      ),
      orderBy: desc(interventions.performedAt),
    });
  }

  async create(ownerId: string, treeId: string, dto: CreateInterventionDto) {
    await this.trees.getOwned(ownerId, treeId);
    return this.record(treeId, dto);
  }

  /** Uso interno (p. ej. al guardar un diagnóstico); no revisa al dueño. */
  async record(treeId: string, dto: CreateInterventionDto) {
    const [entry] = await this.db
      .insert(interventions)
      .values({ ...dto, treeId })
      .returning();
    return entry;
  }
}
