import { Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, count, desc, eq, lt } from 'drizzle-orm';
import { Database, InjectDb } from '../../database/database.module';
import { careTasks, diagnoses, trees } from '../../database/schema';
import { SpeciesService } from '../species/species.service';
import { computeHealthStatus } from './health';
import { CreateTreeDto, UpdateTreeDto } from './trees.dto';

@Injectable()
export class TreesService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly species: SpeciesService,
  ) {}

  /** Colección del usuario, ordenada de peor a mejor salud. */
  async listForOwner(ownerId: string) {
    const rows = await this.db.query.trees.findMany({
      where: eq(trees.ownerId, ownerId),
      with: { species: { columns: { commonName: true, scientificName: true } } },
      orderBy: asc(trees.nickname),
    });
    const order = { CHECK: 0, ATTENTION: 1, HEALTHY: 2 } as const;
    return rows.sort((a, b) => order[a.healthStatus] - order[b.healthStatus]);
  }

  /** Devuelve el árbol solo si pertenece al usuario; si no, 404. */
  async getOwned(ownerId: string, treeId: string) {
    const tree = await this.db.query.trees.findFirst({
      where: and(eq(trees.id, treeId), eq(trees.ownerId, ownerId)),
      with: { species: true },
    });
    if (!tree) throw new NotFoundException('Árbol no encontrado');
    return tree;
  }

  /** Ficha completa: datos, fotos, próximos cuidados y último diagnóstico. */
  async getDetail(ownerId: string, treeId: string) {
    await this.getOwned(ownerId, treeId);
    return this.db.query.trees.findFirst({
      where: eq(trees.id, treeId),
      with: {
        species: true,
        photos: { orderBy: (p, { desc }) => desc(p.takenAt), limit: 12 },
        careTasks: {
          where: (t, { eq }) => eq(t.status, 'PENDING'),
          orderBy: (t, { asc }) => asc(t.dueDate),
          limit: 5,
        },
        diagnoses: { orderBy: (d, { desc }) => desc(d.createdAt), limit: 1, with: { pest: true } },
      },
    });
  }

  async create(ownerId: string, dto: CreateTreeDto) {
    await this.species.findById(dto.speciesId);
    const [tree] = await this.db
      .insert(trees)
      .values({ ...dto, ownerId })
      .returning();
    return tree;
  }

  async update(ownerId: string, treeId: string, dto: UpdateTreeDto) {
    await this.getOwned(ownerId, treeId);
    const [tree] = await this.db.update(trees).set(dto).where(eq(trees.id, treeId)).returning();
    return tree;
  }

  async remove(ownerId: string, treeId: string) {
    await this.getOwned(ownerId, treeId);
    await this.db.delete(trees).where(eq(trees.id, treeId));
  }

  /** Recalcula el indicador de salud a partir del último diagnóstico y los cuidados vencidos. */
  async refreshHealth(treeId: string) {
    const today = new Date().toISOString().slice(0, 10);
    const [latestDiagnosis] = await this.db
      .select({ label: diagnoses.label, confidence: diagnoses.confidence })
      .from(diagnoses)
      .where(and(eq(diagnoses.treeId, treeId), eq(diagnoses.status, 'COMPLETED')))
      .orderBy(desc(diagnoses.createdAt))
      .limit(1);
    const [{ overdue }] = await this.db
      .select({ overdue: count() })
      .from(careTasks)
      .where(
        and(
          eq(careTasks.treeId, treeId),
          eq(careTasks.status, 'PENDING'),
          lt(careTasks.dueDate, today),
        ),
      );

    const healthStatus = computeHealthStatus({ latestDiagnosis, overdueTasks: overdue });
    await this.db.update(trees).set({ healthStatus }).where(eq(trees.id, treeId));
    return healthStatus;
  }
}
